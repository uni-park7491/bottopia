import { useCallback, useEffect, useRef, useState } from 'react';
import { toCloudProject } from '../../../lib/canvas/cloud-contract';
import type { CanvasProject } from '../../../lib/canvas/types';

type Snapshot = { project: CanvasProject; revision: string; updatedAt: string };
type Baseline = { revision: string; fingerprint: string };
type SyncState = { projectId: string; shared: boolean; status: 'checking' | 'local' | 'synced' | 'conflict' | 'offline' | 'deleted'; message?: string };
type Action = 'watch' | 'enable' | 'pull' | 'push' | 'disable';

class CloudError extends Error {
  constructor(readonly status: number, message: string, readonly revision?: string) { super(message); }
}

async function cloudRequest<T>(path: string, signal: AbortSignal, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/canvas/${path}`, {
    method, signal, cache: 'no-store', credentials: 'same-origin', mode: 'same-origin', redirect: 'error',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new CloudError(response.status, typeof result?.error === 'string' ? result.error : '캔버스 공유에 연결하지 못했습니다.', typeof result?.revision === 'string' ? result.revision : undefined);
  }
  return result as T;
}

async function fingerprint(project: CanvasProject): Promise<string> {
  const { title, nodes, edges, groups } = toCloudProject(project);
  const key = JSON.stringify([
    title,
    nodes.map(node => [node.id, node.kind, node.x, node.y, node.title, node.text, node.modelId, node.aspectRatio, node.resolution, node.durationSeconds, node.generateAudio, node.count ?? 1, node.groupId ?? '']),
    edges.map(edge => [edge.id, edge.source, edge.target]),
    groups.map(group => [group.id, group.title]),
  ]);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
}

function loadBaseline(key: string): Baseline | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null');
    return value && typeof value.revision === 'string' && /^[0-9a-f]{64}$/.test(value.fingerprint) ? value : null;
  } catch { return null; }
}

function saveBaseline(key: string, value: Baseline | null) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch { /* The active tab still retains its baseline. */ }
}

export function applySharedCanvasGraph(current: CanvasProject, graph: CanvasProject): CanvasProject {
  const oldNodes = new Map(current.nodes.map(node => [node.id, node]));
  const sharedIds = new Set(graph.nodes.map(node => node.id));
  if (current.nodes.some(node => !sharedIds.has(node.id) && (node.assetIds.length || node.job))) {
    throw new Error('원본이나 생성 결과가 연결된 노드가 있어 자동으로 가져올 수 없습니다.');
  }
  return {
    ...current, title: graph.title, edges: graph.edges, groups: graph.groups,
    nodes: graph.nodes.map(node => {
      const previous = oldNodes.get(node.id);
      if (!previous) return node;
      if (node.kind !== previous.kind) throw new Error('동일한 노드의 유형이 변경되었습니다. 다른 작업으로 저장해주세요.');
      return { ...node, assetIds: previous.assetIds, selectedAssetId: previous.selectedAssetId, job: previous.job };
    }),
  };
}

export function useCanvasCloudSync(
  memberId: string,
  projectId: string | undefined,
  getProject: () => CanvasProject | null,
  applyGraph: (expected: CanvasProject, remote: CanvasProject) => boolean,
) {
  const [state, setState] = useState<SyncState | null>(null);
  const [pendingFor, setPendingFor] = useState<string | null>(null);
  const runner = useRef<((action: Action) => Promise<boolean | void>) | null>(null);

  useEffect(() => {
    if (!projectId) return;
    const key = `bottopia-canvas-cloud:${memberId}/${projectId}`;
    const url = `projects/${encodeURIComponent(projectId)}`;
    const controller = new AbortController();
    const { signal } = controller;
    let baseline = loadBaseline(key);
    let linked = Boolean(baseline);
    let running: Promise<boolean | void> | null = null;

    function publish(status: SyncState['status'], message?: string) {
      if (signal.aborted) return;
      const next = { projectId: projectId!, shared: linked, status, message };
      setState(previous => previous?.projectId === next.projectId && previous.shared === next.shared && previous.status === next.status && previous.message === next.message ? previous : next);
    }
    function remember(value: Baseline | null) {
      baseline = value;
      saveBaseline(key, value);
    }

    async function reconcile(action: Action) {
      if (signal.aborted) return;
      const current = getProject();
      if (!current || current.id !== projectId) return;
      try {
        let remote: Snapshot | null;
        let deletedRevision: string | undefined;
        try { remote = await cloudRequest<Snapshot>(url, signal); }
        catch (reason) {
          if (!(reason instanceof CloudError) || ![404, 410].includes(reason.status)) throw reason;
          remote = null;
          if (reason.status === 410) deletedRevision = reason.revision;
        }
        if (signal.aborted || getProject()?.id !== projectId) return;
        if (action === 'disable') {
          if (remote) await cloudRequest(url, signal, 'DELETE', { expectedRevision: remote.revision });
          remember(null); linked = false;
          publish('deleted');
          return true;
        }

        if (!remote) {
          if (action !== 'enable') {
            linked = false;
            remember(null);
            publish(deletedRevision ? 'deleted' : 'local');
            return;
          }
          const latest = getProject();
          if (!latest || latest.id !== projectId) return;
          linked = true;
          const saved = await cloudRequest<Snapshot>(url, signal, 'PUT', {
            project: toCloudProject(latest), expectedRevision: deletedRevision ?? null,
            ...(deletedRevision ? { restore: true } : {}),
          });
          remember({ revision: saved.revision, fingerprint: await fingerprint(saved.project) });
          publish('synced');
          return;
        }

        linked = true;
        const latest = getProject();
        if (!latest || latest.id !== projectId) return;
        const [localKey, remoteKey] = await Promise.all([fingerprint(latest), fingerprint(remote.project)]);
        if (signal.aborted || getProject() !== latest) return;
        if (localKey === remoteKey) {
          remember({ revision: remote.revision, fingerprint: remoteKey });
        } else if (action === 'pull' || (action === 'watch' && baseline?.fingerprint === localKey)) {
          if (!applyGraph(latest, remote.project)) return;
          remember({ revision: remote.revision, fingerprint: remoteKey });
        } else if (action === 'push' || (action === 'watch' && baseline?.fingerprint === remoteKey)) {
          const saved = await cloudRequest<Snapshot>(url, signal, 'PUT', { project: toCloudProject(latest), expectedRevision: remote.revision });
          remember({ revision: saved.revision, fingerprint: await fingerprint(saved.project) });
        } else {
          publish('conflict', '기기와 MCP에 서로 다른 변경이 있습니다. 적용할 작업을 선택하세요.');
          return;
        }
        publish('synced');
      } catch (reason) {
        if (signal.aborted) return;
        publish(reason instanceof CloudError && reason.status === 409 ? 'conflict' : 'offline', reason instanceof Error ? reason.message : '캔버스 공유에 연결하지 못했습니다.');
      }
    }

    async function run(action: Action) {
      if (action === 'watch' && running) return;
      if (action !== 'watch') setPendingFor(projectId!);
      while (running) await running;
      if (signal.aborted) return;
      const task = reconcile(action);
      running = task;
      try { return await task; }
      finally {
        if (running === task) running = null;
        if (!signal.aborted && action !== 'watch') setPendingFor(null);
      }
    }

    runner.current = run;
    void run('watch');
    const interval = window.setInterval(() => { if (linked && document.visibilityState === 'visible') void run('watch'); }, 3500);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      runner.current = null;
      setPendingFor(previous => previous === projectId ? null : previous);
    };
  }, [memberId, projectId, getProject, applyGraph]);

  const sync = useCallback((action: Exclude<Action, 'watch'> | 'retry') => runner.current?.(action === 'retry' ? 'watch' : action) ?? Promise.resolve(), []);
  function isShared() {
    if (!projectId) return false;
    return Boolean((state?.projectId === projectId && state.shared) || loadBaseline(`bottopia-canvas-cloud:${memberId}/${projectId}`));
  }
  return { state: state?.projectId === projectId ? state : null, pending: pendingFor !== null && pendingFor === projectId, isShared, sync };
}

export type CanvasMcpConnection = { id: string; projectId: string; label: string; createdAt: string; expiresAt: string; revokedAt?: string | null };

export function listCanvasMcpConnections(projectId: string, signal: AbortSignal) {
  return cloudRequest<{ connections: CanvasMcpConnection[] }>(`mcp-connections?projectId=${encodeURIComponent(projectId)}`, signal);
}

export function createCanvasMcpConnection(projectId: string, signal: AbortSignal) {
  return cloudRequest<{ connection: CanvasMcpConnection; token: string; endpoint: string }>('mcp-connections', signal, 'POST', { projectId, label: '캔버스 에이전트' });
}

export function revokeCanvasMcpConnection(id: string, signal: AbortSignal) {
  return cloudRequest<{ revoked: boolean }>(`mcp-connections/${encodeURIComponent(id)}`, signal, 'DELETE');
}
