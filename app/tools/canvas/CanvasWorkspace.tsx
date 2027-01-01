'use client';
// Document navigation exits the isolated workspace and runs the unsaved-work guard.
/* eslint-disable @next/next/no-html-link-for-pages */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent, KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import type { CanvasAsset, CanvasJob, CanvasKind, CanvasNode, CanvasProject, ModelAvailability } from '../../../lib/canvas/types';
import { canConnect, collectInputs, connectNodes, createNode, createProject, duplicateNodes, fitViewport, groupNodes, MAX_NODES, NODE_HEIGHT, NODE_WIDTH, removeNodes, screenToWorld, ungroupNodes } from '../../../lib/canvas/graph';
import { estimateGenerationCost, MODELS } from '../../../lib/canvas/models';
import { CanvasSaveConflictError, deleteProject, listProjects, loadAssets, loadProjectSnapshot, saveProject } from './canvas-store';
import { makeArchive, readArchive } from './canvas-archive';
import { CanvasClientError, deleteReferences, inspectAsset, pollGeneration, submitGeneration, uploadReferences } from './canvas-generation';
import { downloadFile } from '../download';
import DraftImport from './DraftImport';
import { draftProject, type StudioDraft } from './draft';
import CanvasMinimap from './CanvasMinimap';
import CanvasIcon from './CanvasIcon';
import { recoverRequestJob } from './canvas-job-recovery';
import { quoteCredits } from '../../../lib/credits/pricing';
import { applyCanvasAgentPlan, type CanvasAgentPlan } from '../../../lib/canvas/agent-plan';
import { commitCanvasEdit } from '../../../lib/canvas/edit';
import { isCloudId, toCloudProject } from '../../../lib/canvas/cloud-contract';
import CanvasAgentPanel from './CanvasAgentPanel';
import { pinchViewport } from '../../../lib/canvas/viewport';
import { nodesInSelection, selectionBounds, type SelectionBounds } from '../../../lib/canvas/selection';
import { downloadDroppedImage, droppedImageUrl } from './canvas-drop';
import { registerCanvasSiteTools } from './canvas-webmcp';
import { applySharedCanvasGraph, useCanvasCloudSync } from './canvas-cloud-sync';
import './canvas.css';

const TOOLS: Array<{ kind: CanvasKind; label: string; icon: string }> = [
  { kind: 'text', label: '텍스트', icon: 'T' }, { kind: 'image', label: '이미지', icon: '▧' },
  { kind: 'video', label: '영상', icon: '▶' }, { kind: 'audio', label: '오디오', icon: '♫' }, { kind: 'script', label: '스크립트', icon: '≡' },
];
const JOB_LABELS = { queued: '접수됨', running: '생성 중', succeeded: '완료', failed: '실패', unknown: '확인 필요' };
const NODE_PORT_Y = NODE_HEIGHT / 2;
type NodeMenu = { x: number; y: number; world: { x: number; y: number }; sourceId?: string; fit?: boolean };
type Panel = 'history' | 'tools' | 'shortcuts' | 'guide' | 'view' | null;
type SaveState = 'loading' | 'dirty' | 'saving' | 'saved' | 'error' | 'conflict';
type CreditBalance = { available: number; reserved: number; activeCount: number; pricingConfigured: boolean };
type PreparedTargets = { projectId: string; updatedAt: string; nodeIds: string[] };
type ProjectSummary = { id: string; title: string; updatedAt: string };
type Drag = {
  kind: 'pan' | 'nodes' | 'connection' | 'selection'; pointerId: number; startX: number; startY: number;
  viewport: CanvasProject['viewport']; nodes?: Array<{ id: string; x: number; y: number }>; sourceId?: string;
  tapToDismiss?: boolean; moved?: boolean;
  selection?: { projectId: string; start: { x: number; y: number }; before: string[]; additive: string[] };
};
const activeJob = (node: CanvasNode) => !!node.job && !['succeeded', 'failed'].includes(node.job.state);
const errorMessage = (error: unknown) => error instanceof Error ? error.message : '작업을 마치지 못했습니다. 다시 확인해주세요.';

function MediaPreview({ asset, kind = 'image' }: { asset?: CanvasAsset; kind?: CanvasAsset['kind'] }) {
  const [failedId, setFailedId] = useState('');
  const element = useRef<HTMLImageElement | HTMLVideoElement | HTMLAudioElement | null>(null);
  const blob = asset?.blob, remoteUrl = asset?.remoteUrl;
  useEffect(() => {
    const target = element.current;
    if (!target) return;
    const blobUrl = blob ? URL.createObjectURL(blob) : undefined;
    target.src = blobUrl ?? remoteUrl ?? '';
    return () => {
      if (target instanceof HTMLMediaElement) target.pause();
      target.removeAttribute('src');
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blob, remoteUrl]);
  if (!asset) return <div className="bc-media-empty"><CanvasIcon name={kind} width="26" height="26" /><p className="bc-sr-only">미디어를 올리거나 노드를 연결해 생성하세요.</p></div>;
  if (failedId === asset.id) return <div className="bc-preview-failed"><p>미리보기를 불러오지 못했습니다.</p>{asset.remoteUrl && <a href={asset.remoteUrl} target="_blank" rel="noopener noreferrer">원본 파일 열기 ↗</a>}</div>;
  if (asset.kind === 'image') return <img className="bc-media" crossOrigin="anonymous" onError={() => setFailedId(asset.id)} ref={value => { element.current = value; }} alt={asset.name} loading="lazy" draggable={false} />; // eslint-disable-line @next/next/no-img-element
  if (asset.kind === 'video') return <video className="bc-media" crossOrigin="anonymous" onError={() => setFailedId(asset.id)} ref={value => { element.current = value; }} controls playsInline preload="metadata" aria-label={asset.name} />;
  return <div className="bc-audio-preview"><span aria-hidden="true">♫</span><audio crossOrigin="anonymous" onError={() => setFailedId(asset.id)} ref={value => { element.current = value; }} controls preload="metadata" aria-label={asset.name} /></div>;
}

export default function CanvasWorkspace({ memberId, onOpenTools, active = true }: { memberId: string; onOpenTools?: () => void; active?: boolean }) {
  const [project, setProject] = useState<CanvasProject | null>(null);
  const [assets, setAssets] = useState<CanvasAsset[]>([]);
  const [owner, setOwner] = useState('');
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [models, setModels] = useState<ModelAvailability[]>(MODELS.map(model => ({ ...model, connected: false, canGenerate: false })));
  const [selected, setSelected] = useState<string[]>([]);
  const [selectionBox, setSelectionBox] = useState<SelectionBounds | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [connectionPoint, setConnectionPoint] = useState<{ x: number; y: number } | null>(null);
  const [hand, setHand] = useState(false);
  const [spaceHand, setSpaceHand] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('loading');
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [agentOpen, setAgentOpen] = useState(false);
  const [siteToolsProject, setSiteToolsProject] = useState<string | null>(null);
  const [creditBalance, setCreditBalance] = useState<CreditBalance | null>(null);
  const [creditError, setCreditError] = useState(false);
  const [preparedTargets, setPreparedTargets] = useState<PreparedTargets | null>(null);
  const [nodeMenu, setNodeMenu] = useState<NodeMenu | null>(null);
  const [showMinimap, setShowMinimap] = useState(false);
  const [showEdges, setShowEdges] = useState(true);
  const [snap, setSnap] = useState(false);
  const [stageSize, setStageSize] = useState({ width: 1024, height: 720 });
  const [composerHeight, setComposerHeight] = useState(220);
  const stage = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLDivElement>(null);
  const mediaInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const uploadTarget = useRef<string | null>(null);
  const uploadReferenceTarget = useRef<string | null>(null);
  const projectRef = useRef<CanvasProject | null>(null);
  const assetsRef = useRef<CanvasAsset[]>([]);
  const ownerRef = useRef('');
  const busyRef = useRef<string | null>(null);
  const drag = useRef<Drag | null>(null);
  const touchPoints = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ viewport: CanvasProject['viewport']; points: [{ x: number; y: number }, { x: number; y: number }] } | null>(null);
  const undoStack = useRef<CanvasProject[]>([]);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const leavingForHome = useRef(false);
  const persistedAssets = useRef(new Map<string, Map<string, CanvasAsset>>());
  const storageRevisions = useRef(new Map<string, string | null>());
  const storageConflicts = useRef(new Set<string>());
  const retiredProjects = useRef(new Set<string>());
  const selectionRef = useRef<string[]>([]);
  const agentModels = useRef(models);
  const siteToolsController = useRef<AbortController | null>(null);
  const firstSelectedId = selected[0];
  const composerVisible = !!firstSelectedId && !connectionPoint && !agentOpen;

  const refreshCredits = useCallback(async () => {
    try {
      const response = await fetch('/api/credits', { credentials: 'same-origin', cache: 'no-store' });
      const value = await response.json();
      if (!response.ok || value.userId !== memberId || !Number.isSafeInteger(value.availableCredits) || value.availableCredits < 0 || !Number.isSafeInteger(value.reservedCredits) || value.reservedCredits < 0 || typeof value.pricingConfigured !== 'boolean' || !Array.isArray(value.activeOperations)) throw new Error();
      if (ownerRef.current === memberId) {
        setCreditBalance({ available: value.availableCredits, reserved: value.reservedCredits, activeCount: value.activeOperations.length, pricingConfigured: value.pricingConfigured });
        setCreditError(false);
      }
    } catch { if (ownerRef.current === memberId) setCreditError(true); }
  }, [memberId]);

  useEffect(() => {
    if (owner !== memberId) return;
    void refreshCredits();
    const refresh = () => { if (document.visibilityState === 'visible') void refreshCredits(); };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [owner, memberId, refreshCredits]);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setStageSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, [project?.id, owner]);

  useEffect(() => {
    const element = composer.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setComposerHeight(entry.borderBoxSize?.[0]?.blockSize ?? element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [firstSelectedId, composerVisible, owner]);

  const commit = useCallback((edit: (current: CanvasProject) => CanvasProject, remember = true) => {
    const current = projectRef.current;
    if (!current || ownerRef.current !== memberId || busyRef.current === 'project' || busyRef.current === 'import') return;
    const next = commitCanvasEdit(current, edit(current));
    if (remember) { undoStack.current.push(current); if (undoStack.current.length > 30) undoStack.current.shift(); }
    projectRef.current = next; setProject(next); setSaveState(storageConflicts.current.has(`${memberId}/${next.id}`) ? 'conflict' : 'dirty');
  }, [memberId]);

  const putAssets = useCallback((next: CanvasAsset[]) => {
    assetsRef.current = next; setAssets(next); setSaveState(storageConflicts.current.has(`${ownerRef.current}/${projectRef.current?.id}`) ? 'conflict' : 'dirty');
  }, []);

  const persist = useCallback(async (snapshot: CanvasProject, media: CanvasAsset[]) => {
    const cacheKey = `${memberId}/${snapshot.id}`;
    if (storageConflicts.current.has(cacheKey)) { setSaveState('conflict'); throw new CanvasSaveConflictError(); }
    if (retiredProjects.current.has(cacheKey)) throw new Error('삭제한 작업은 다시 저장하지 않습니다.');
    setSaveState('saving');
    const task = saveQueue.current.catch(() => {}).then(async () => {
      if (storageConflicts.current.has(cacheKey)) throw new CanvasSaveConflictError();
      if (retiredProjects.current.has(cacheKey)) throw new Error('삭제한 작업은 다시 저장하지 않습니다.');
      const previous = persistedAssets.current.get(cacheKey);
      const changed = media.filter(asset => previous?.get(asset.id) !== asset);
      let revision: string;
      try { revision = await saveProject(memberId, snapshot, changed, storageRevisions.current.get(cacheKey) ?? null); }
      catch (error) { if (error instanceof CanvasSaveConflictError) storageConflicts.current.add(cacheKey); throw error; }
      storageRevisions.current.set(cacheKey, revision);
      persistedAssets.current.set(cacheKey, new Map(media.map(asset => [asset.id, asset])));
    });
    saveQueue.current = task;
    try {
      await task;
      if (ownerRef.current === memberId && projectRef.current === snapshot && assetsRef.current === media && !storageConflicts.current.has(cacheKey)) setSaveState('saved');
      if (ownerRef.current === memberId) setProjects(rows => [{ id: snapshot.id, title: snapshot.title, updatedAt: snapshot.updatedAt }, ...rows.filter(row => row.id !== snapshot.id)].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    } catch (error) {
      if (error instanceof CanvasSaveConflictError) storageConflicts.current.add(cacheKey);
      if (ownerRef.current === memberId && projectRef.current?.id === snapshot.id) {
        setSaveState(error instanceof CanvasSaveConflictError ? 'conflict' : 'error');
        setMessage(error instanceof CanvasSaveConflictError ? error.message : `기기 저장 실패: ${errorMessage(error)} 작업 파일로 내려받아 보관해주세요.`);
      }
      throw error;
    }
  }, [memberId]);

  const adopt = useCallback((next: CanvasProject, media: CanvasAsset[], revision: string | null) => {
    siteToolsController.current?.abort();
    setSiteToolsProject(null);
    projectRef.current = next; assetsRef.current = media; ownerRef.current = memberId;
    const cacheKey = `${memberId}/${next.id}`;
    storageRevisions.current.set(cacheKey, revision); storageConflicts.current.delete(cacheKey);
    if (revision !== null) persistedAssets.current.set(cacheKey, new Map(media.map(asset => [asset.id, asset])));
    setProject(next); setAssets(media); setOwner(memberId); setSelected([]); setSelectedEdge(null); setConnecting(null); setNodeMenu(null); setPanel(null);
    setPreparedTargets(null); setAgentOpen(false); setTitleDraft(null);
    undoStack.current = []; setSaveState(revision !== null ? 'saved' : 'dirty');
  }, [memberId]);

  useEffect(() => { selectionRef.current = selected; }, [selected]);
  useEffect(() => { agentModels.current = models; }, [models]);

  const toggleSiteTools = useCallback(async () => {
    if (siteToolsController.current && !siteToolsController.current.signal.aborted) {
      siteToolsController.current.abort();
      setSiteToolsProject(null);
      return;
    }
    const opened = projectRef.current;
    if (!active || !opened || ownerRef.current !== memberId) return;
    const controller = new AbortController();
    siteToolsController.current = controller;
    controller.signal.addEventListener('abort', () => setSiteToolsProject(null), { once: true });
    const read = () => {
      const project = projectRef.current;
      if (!project || ownerRef.current !== memberId) throw new Error('캔버스에 다시 로그인해주세요.');
      return { project, selectedIds: selectionRef.current };
    };
    try {
      await registerCanvasSiteTools(opened.id, controller.signal, read, plan => {
        const { project } = read();
        if (busyRef.current) throw new Error('진행 중인 작업이 끝난 뒤 노드를 수정해주세요.');
        if (storageConflicts.current.has(`${memberId}/${project.id}`)) throw new CanvasSaveConflictError();
        const edited = applyCanvasAgentPlan(project, plan, agentModels.current);
        commit(() => edited.project);
        setPreparedTargets(null);
        if (edited.addedNodeIds.length) setSelected(edited.addedNodeIds);
        setMessage('에이전트가 캔버스 노드를 수정했습니다.');
        return { project: projectRef.current!, addedNodeIds: edited.addedNodeIds };
      });
      if (!controller.signal.aborted) setSiteToolsProject(opened.id);
    } catch (error) {
      if (!controller.signal.aborted) setMessage(errorMessage(error));
      controller.abort();
    }
  }, [active, commit, memberId]);

  useEffect(() => {
    if (active) return () => siteToolsController.current?.abort();
  }, [active, memberId]);

  const readSharedProject = useCallback(() => {
    const current = projectRef.current;
    if (!current || ownerRef.current !== memberId || storageConflicts.current.has(`${memberId}/${current.id}`)) return null;
    return current;
  }, [memberId]);
  const mergeSharedProject = useCallback((expected: CanvasProject, remote: CanvasProject) => {
    if (readSharedProject() !== expected || busyRef.current || drag.current || expected.nodes.some(activeJob)) return false;
    commit(() => applySharedCanvasGraph(expected, remote));
    setSelected(previous => previous.filter(id => remote.nodes.some(node => node.id === id)));
    setSelectedEdge(null);
    setPreparedTargets(null);
    setMessage('MCP에서 수정한 캔버스를 반영했습니다.');
    return true;
  }, [commit, readSharedProject]);
  const cloud = useCanvasCloudSync(memberId, active && owner === memberId ? project?.id : undefined, readSharedProject, mergeSharedProject);

  useEffect(() => {
    let cancelled = false;
    const abort = new AbortController();
    void listProjects(memberId).then(async rows => {
      if (cancelled) return;
      setProjects(rows);
      // Fast Refresh reruns effects; preserve an already active draft for this member.
      if (ownerRef.current === memberId && projectRef.current) return;
      const requested = new URLSearchParams(window.location.search).get('project');
      if (isCloudId(requested)) {
        // A deliberate copy gets its own identity. Existing local media, jobs and cloud revisions stay intact.
        const options = { credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: abort.signal } as const;
        const session = await fetch('/api/auth/session', options);
        if (!session.ok || (await session.json()).user?.id !== memberId) throw new Error('로그인 계정을 확인해 주세요.');
        const response = await fetch('/api/canvas/projects/' + requested, options);
        if (!response.ok) throw new Error('계정 프로젝트를 열지 못했습니다. 원본은 그대로 유지됩니다.');
        const copy = toCloudProject((await response.json()).project);
        if (copy.id !== requested) throw new Error('프로젝트 정보를 확인해 주세요.');
        if (cancelled || projectRef.current) return;
        adopt({ ...copy, id: crypto.randomUUID(), title: copy.title.slice(0, 155) + ' 사본' }, [], null);
        setMessage('계정 저장본을 사본으로 열었습니다. 원본과 기기의 미디어는 그대로 유지됩니다.');
        return;
      }
      const first = rows[0];
      const [saved, media] = first ? await Promise.all([loadProjectSnapshot(memberId, first.id), loadAssets(memberId, first.id)]) : [null, [] as CanvasAsset[]];
      if (!cancelled && !(ownerRef.current === memberId && projectRef.current)) adopt(saved?.project ?? createProject(), media, saved?.revision ?? null);
    }).catch(error => {
      if (!cancelled && !(ownerRef.current === memberId && projectRef.current)) { adopt(createProject(), [], null); setSaveState('error'); setMessage(`저장된 작업을 읽지 못했습니다. ${errorMessage(error)}`); }
    });
    void fetch('/api/canvas/models', { credentials: 'same-origin', cache: 'no-store', signal: abort.signal })
      .then(async response => { if (!response.ok) throw new Error('모델 연결 상태를 읽지 못했습니다.'); return response.json(); })
      .then(data => { if (!cancelled && Array.isArray(data.models)) setModels(data.models); })
      .catch(error => { if (!cancelled && error.name !== 'AbortError') setMessage(errorMessage(error)); });
    return () => { cancelled = true; abort.abort(); };
  }, [memberId, adopt]);

  useEffect(() => {
    if (!project || owner !== memberId || busy === 'project' || busy === 'import' || saveState === 'saved' || saveState === 'loading' || saveState === 'error' || saveState === 'conflict') return;
    const timer = window.setTimeout(() => { void persist(project, assets).catch(() => {}); }, 650);
    return () => window.clearTimeout(timer);
  }, [project, assets, memberId, owner, busy, persist, saveState]);

  useEffect(() => {
    const resetHomeNavigation = () => {
      if (!leavingForHome.current) return false;
      leavingForHome.current = false;
      busyRef.current = null;
      setBusy(null);
      return true;
    };
    const warn = (event: BeforeUnloadEvent) => {
      if (resetHomeNavigation()) return;
      if (titleDraft !== null || saveState === 'dirty' || saveState === 'saving' || saveState === 'error' || saveState === 'conflict' || busyRef.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    window.addEventListener('pageshow', resetHomeNavigation);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('pageshow', resetHomeNavigation);
    };
  }, [saveState, titleDraft]);

  useEffect(() => {
    if (owner !== memberId) return;
    let cancelled = false;
    let timer: number;
    async function tick() {
      const current = projectRef.current;
      if (!current || ownerRef.current !== memberId) return;
      if (busyRef.current === 'project' || busyRef.current === 'import') { timer = window.setTimeout(tick, 1500); return; }
      const jobs = current.nodes.filter(node => activeJob(node) && node.job?.receipt);
      for (const node of jobs) {
        if (cancelled) break;
        const receipt = node.job!.receipt;
        try {
          const result = await pollGeneration(receipt);
          if (cancelled || projectRef.current?.id !== current.id || busyRef.current === 'project' || busyRef.current === 'import') continue;
          const latest = projectRef.current.nodes.find(item => item.id === node.id);
          if (!latest?.job || latest.job.receipt !== receipt) continue;
          const newAssets: CanvasAsset[] = result.outputs.flatMap((output, index) => {
            if (assetsRef.current.some(asset => asset.jobReceipt === receipt && asset.outputIndex === index)) return [];
            const ext = output.kind === 'image' ? 'png' : output.kind === 'video' ? 'mp4' : 'mp3';
            return [{ id: crypto.randomUUID(), kind: output.kind, name: `${latest.title || '생성 결과'}-${index + 1}.${ext}`, mime: output.mime ?? `${output.kind}/${ext === 'mp3' ? 'mpeg' : ext}`, bytes: 0, remoteUrl: output.url, jobReceipt: receipt, outputIndex: index, ...(output.kind === 'video' ? { durationSeconds: latest.durationSeconds } : {}) }];
          });
          if (newAssets.length) putAssets([...assetsRef.current, ...newAssets]);
          commit(value => ({ ...value, nodes: value.nodes.map(item => item.id === node.id ? {
            ...item, assetIds: [...item.assetIds, ...newAssets.map(asset => asset.id)], selectedAssetId: newAssets.at(-1)?.id ?? item.selectedAssetId,
            job: { ...item.job!, state: result.state, message: result.message, pollAfterSeconds: result.pollAfterSeconds },
          } : item) }), false);
          if (result.state === 'succeeded' || result.state === 'failed') {
            void refreshCredits();
            undoStack.current = [];
            try { await persist(projectRef.current!, assetsRef.current); }
            catch { continue; } // Keep confirmed terminal state, outputs and receipt in memory.
            if (latest.job.assetKeys?.length) {
              try {
                await deleteReferences(latest.job.assetKeys);
                if (!cancelled && projectRef.current?.id === current.id) commit(value => ({ ...value, nodes: value.nodes.map(item => item.id === node.id && item.job?.receipt === receipt ? { ...item, job: { ...item.job, assetKeys: [] } } : item) }), false);
              } catch { /* Keep keys in the local receipt for a later explicit cleanup. */ }
            }
          }
        } catch (error) {
          if (!cancelled && projectRef.current?.id === current.id) commit(value => ({ ...value, nodes: value.nodes.map(item => item.id === node.id && item.job?.receipt === receipt ? { ...item, job: { ...item.job, state: 'unknown', message: `결과 확인 지연: ${errorMessage(error)}` } } : item) }), false);
        }
      }
      if (!cancelled) timer = window.setTimeout(tick, Math.max(8, ...jobs.map(node => node.job?.pollAfterSeconds ?? 8)) * 1000);
    }
    timer = window.setTimeout(tick, 1500);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [owner, memberId, commit, persist, putAssets, refreshCredits]);

  const assetMap = useMemo(() => new Map(assets.map(asset => [asset.id, asset])), [assets]);
  const selectedNode = project?.nodes.find(node => node.id === selected[0]);
  const selectedModel = models.find(model => model.id === selectedNode?.modelId);
  const inputs = useMemo(() => {
    if (!project || !selectedNode) return { prompt: '', assetIds: [] as string[], error: '' };
    try { return { ...collectInputs(project, selectedNode.id), error: '' }; }
    catch (error) { return { prompt: '', assetIds: [] as string[], error: errorMessage(error) }; }
  }, [project, selectedNode]);
  const references = inputs.assetIds.map(id => assetMap.get(id)).filter((asset): asset is CanvasAsset => !!asset);
  let estimate: ReturnType<typeof estimateGenerationCost> | undefined;
  let estimateError = inputs.error;
  if (selectedNode && (selectedNode.kind === 'image' || selectedNode.kind === 'video')) {
    try { estimate = estimateGenerationCost({ modelId: selectedNode.modelId, providerId: selectedModel?.providerId, resolution: selectedNode.resolution, durationSeconds: selectedNode.durationSeconds, references }); }
    catch (error) { estimateError = errorMessage(error); }
  }
  const estimatedCredits = estimate?.amount != null && selectedNode && selectedModel && creditBalance?.pricingConfigured ? (() => {
    try { return quoteCredits({ operationId: selectedNode.id, modelId: selectedNode.modelId, prompt: inputs.prompt, aspectRatio: selectedNode.aspectRatio, resolution: selectedNode.resolution, durationSeconds: selectedNode.durationSeconds, generateAudio: selectedNode.generateAudio, references: references.map(ref => ({ kind: ref.kind, durationSeconds: ref.durationSeconds })) }, selectedModel.providerId, true).credits; }
    catch { return null; }
  })() : null;

  function updateNode(nodeId: string, values: Partial<CanvasNode>) {
    commit(value => ({ ...value, nodes: value.nodes.map(node => node.id === nodeId ? { ...node, ...values } : node) }));
  }
  function worldPoint(clientX: number, clientY: number) {
    const rect = stage.current!.getBoundingClientRect();
    return screenToWorld({ x: clientX - rect.left, y: clientY - rect.top }, projectRef.current!.viewport);
  }
  function openNodeMenu(point?: { x: number; y: number }, sourceId?: string) {
    const current = projectRef.current;
    if (!current || !stage.current) return;
    const screen = point ?? { x: stage.current.clientWidth / 2 - 115, y: stage.current.clientHeight - 340 };
    const anchor = current.nodes.find(node => node.id === selected[0]) ?? current.nodes.at(-1);
    const world = point ? screenToWorld(point, current.viewport) : anchor ? { x: anchor.x + NODE_WIDTH + 80, y: anchor.y } : screenToWorld({ x: stage.current.clientWidth / 2, y: stage.current.clientHeight / 2 }, current.viewport);
    if (sourceId) world.y -= NODE_PORT_Y;
    if (!point && !anchor) { world.x -= NODE_WIDTH / 2; world.y -= NODE_HEIGHT / 2; }
    if (!point) while (current.nodes.some(node => Math.abs(node.x - world.x) < NODE_WIDTH + 20 && Math.abs(node.y - world.y) < NODE_HEIGHT + 20)) world.y += NODE_HEIGHT + 40;
    setNodeMenu({ ...screen, world, sourceId, fit: !point }); setPanel(null);
  }
  function createFromMenu(kind: CanvasKind) {
    const current = projectRef.current;
    if (!current || !nodeMenu) return;
    if (current.nodes.length >= MAX_NODES) { setMessage(`노드는 최대 ${MAX_NODES}개까지 추가할 수 있습니다.`); return; }
    try {
      const node = createNode(kind, nodeMenu.world.x, nodeMenu.world.y);
      commit(value => {
        let next = { ...value, nodes: [...value.nodes, node] };
        if (nodeMenu.sourceId) next = connectNodes(next, nodeMenu.sourceId, node.id);
        if (nodeMenu.fit && stage.current) next.viewport = fitViewport(next, stage.current.clientWidth, Math.max(100, stage.current.clientHeight - 180));
        return next;
      });
      setSelected([node.id]); setNodeMenu(null); setConnecting(null); setConnectionPoint(null); setMessage('');
    } catch (error) { setMessage(errorMessage(error)); }
  }
  function fitAll() {
    if (stage.current) commit(value => ({ ...value, viewport: fitViewport(value, stage.current!.clientWidth, Math.max(100, stage.current!.clientHeight - 90)) }), false);
  }
  function arrangeNodes() {
    commit(value => {
      const depth = new Map<string, number>();
      const level = (id: string): number => {
        if (depth.has(id)) return depth.get(id)!;
        const parents = value.edges.filter(edge => edge.target === id);
        const result = parents.length ? Math.max(...parents.map(edge => level(edge.source))) + 1 : 0;
        depth.set(id, result); return result;
      };
      const rows = new Map<number, number>();
      const next = { ...value, nodes: value.nodes.map(node => {
        const column = level(node.id), row = rows.get(column) ?? 0; rows.set(column, row + 1);
        return { ...node, x: column * (NODE_WIDTH + 120), y: row * (NODE_HEIGHT + 72) };
      }) };
      if (stage.current) next.viewport = fitViewport(next, stage.current.clientWidth, Math.max(100, stage.current.clientHeight - 90));
      return next;
    });
  }
  function starter() {
    const current = projectRef.current;
    if (!current || current.nodes.length) return;
    const text = createNode('text', 0, 80), image = createNode('image', NODE_WIDTH + 120, 80), video = createNode('video', 2 * (NODE_WIDTH + 120), 80);
    text.title = '장면의 시작';
    let next = { ...current, nodes: [text, image, video] };
    next = connectNodes(connectNodes(next, text.id, image.id), image.id, video.id);
    if (stage.current) next.viewport = fitViewport(next, stage.current.clientWidth, stage.current.clientHeight);
    commit(() => next); setSelected([text.id]);
  }
  function connect(source: string, target: string) {
    try { commit(value => connectNodes(value, source, target)); setConnecting(null); setConnectionPoint(null); setNodeMenu(null); setMessage(''); }
    catch (error) { setMessage(errorMessage(error)); }
  }
  function removeSelection() {
    if (!projectRef.current) return;
    if (selected.some(id => { const node = projectRef.current!.nodes.find(item => item.id === id); return node && (activeJob(node) || busyRef.current === id); })) { setMessage('진행 중인 노드는 결과 확인 후 삭제할 수 있습니다.'); return; }
    if (selectedEdge) { commit(value => ({ ...value, edges: value.edges.filter(edge => edge.id !== selectedEdge) })); setSelectedEdge(null); }
    else { commit(value => removeNodes(value, selected)); setSelected([]); }
    stage.current?.focus({ preventScroll: true });
  }
  function duplicateSelection() {
    try {
      const before = projectRef.current?.nodes.length ?? 0;
      commit(value => duplicateNodes(value, selected)); setSelected(projectRef.current?.nodes.slice(before).map(node => node.id) ?? []);
    } catch (error) { setMessage(errorMessage(error)); }
  }
  function undo() {
    if (busyRef.current || projectRef.current?.nodes.some(activeJob)) { setMessage('생성 중에는 실행 취소를 잠시 사용할 수 없습니다.'); return; }
    const previous = undoStack.current.pop();
    if (previous) { commit(() => previous, false); setSelected([]); }
  }
  function zoomAt(factor: number, point?: { x: number; y: number }) {
    const current = projectRef.current;
    if (!current || !stage.current) return;
    const screen = point ?? { x: stage.current.clientWidth / 2, y: stage.current.clientHeight / 2 };
    const world = screenToWorld(screen, current.viewport);
    const zoom = Math.max(0.1, Math.min(3, current.viewport.zoom * factor));
    commit(value => ({ ...value, viewport: { zoom, x: screen.x - world.x * zoom, y: screen.y - world.y * zoom } }), false);
  }
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const wheel = (event: globalThis.WheelEvent) => {
      if ((event.target as Element).closest('textarea,input,select,video,audio,.bc-floating-ui')) {
        if (event.ctrlKey || event.metaKey) event.preventDefault();
        return;
      }
      const current = projectRef.current;
      if (!current) return;
      event.preventDefault();
      if (drag.current?.kind === 'selection') return;
      if (event.ctrlKey || event.metaKey) {
        const rect = element.getBoundingClientRect();
        const screen = { x: event.clientX - rect.left, y: event.clientY - rect.top };
        const world = screenToWorld(screen, current.viewport);
        const zoom = Math.max(0.1, Math.min(3, current.viewport.zoom * Math.exp(-event.deltaY * 0.008)));
        commit(value => ({ ...value, viewport: { zoom, x: screen.x - world.x * zoom, y: screen.y - world.y * zoom } }), false);
      } else commit(value => ({ ...value, viewport: { ...value.viewport, x: value.viewport.x - event.deltaX, y: value.viewport.y - event.deltaY } }), false);
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [project?.id, owner, commit]);
  function captureTouch(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch' || !projectRef.current || (event.target as Element).closest('.bc-floating-ui,button,input,textarea,select,video,audio,a')) return;
    touchPoints.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (touchPoints.current.size < 2) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const points = [...touchPoints.current.values()].slice(0, 2).map(point => ({ x: point.x - rect.left, y: point.y - rect.top })) as [{ x: number; y: number }, { x: number; y: number }];
    pinch.current = { viewport: projectRef.current.viewport, points };
    drag.current = null; setSelectionBox(null); setConnecting(null); setConnectionPoint(null);
    for (const id of touchPoints.current.keys()) event.currentTarget.setPointerCapture(id);
    event.preventDefault(); event.stopPropagation();
  }
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('.bc-node,.bc-group,.bc-floating-ui,button')) return;
    if (event.button !== 0 && event.button !== 1) return;
    const current = projectRef.current;
    if (!current || drag.current) return;
    const panning = hand || spaceHand || event.button === 1 || event.pointerType === 'touch';
    // An edge's own click handler must retain its target instead of being captured by the stage.
    if (!panning && (event.target as Element).closest('.bc-edge-hit')) {
      setConnecting(null); setConnectionPoint(null); setNodeMenu(null); setPanel(null);
      return;
    }
    setSelectionBox(null);
    if (panning) drag.current = { kind: 'pan', pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, viewport: current.viewport, tapToDismiss: event.pointerType === 'touch' && !hand && !spaceHand };
    else {
      const rect = event.currentTarget.getBoundingClientRect();
      drag.current = { kind: 'selection', pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, viewport: current.viewport,
        selection: { projectId: current.id, start: { x: event.clientX - rect.left, y: event.clientY - rect.top }, before: selected, additive: event.shiftKey ? selected : [] } };
      if (!event.shiftKey) setSelected([]);
      setSelectedEdge(null); setConnecting(null); setNodeMenu(null); setPanel(null);
      event.preventDefault();
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    stage.current?.focus({ preventScroll: true });
  }
  function nodePointerDown(event: PointerEvent<HTMLElement>, node: CanvasNode) {
    if (event.button !== 0) return;
    event.stopPropagation(); event.preventDefault();
    if (hand || spaceHand) {
      drag.current = { kind: 'pan', pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, viewport: projectRef.current!.viewport };
      stage.current?.setPointerCapture(event.pointerId);
      return;
    }
    const next = event.shiftKey ? selected.includes(node.id) ? selected.filter(id => id !== node.id) : [...selected, node.id] : selected.includes(node.id) ? selected : [node.id];
    setSelected(next); setSelectedEdge(null);
    if (event.shiftKey) return;
    undoStack.current.push(projectRef.current!); if (undoStack.current.length > 30) undoStack.current.shift();
    drag.current = { kind: 'nodes', pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, viewport: projectRef.current!.viewport, nodes: projectRef.current!.nodes.filter(item => next.includes(item.id)).map(item => ({ id: item.id, x: item.x, y: item.y })) };
    stage.current?.setPointerCapture(event.pointerId);
  }
  function updateSelection(state: Drag, clientX: number, clientY: number) {
    const current = projectRef.current;
    if (!state.selection || !current || state.selection.projectId !== current.id) return;
    if (!state.moved && Math.hypot(clientX - state.startX, clientY - state.startY) < 4) return;
    state.moved = true;
    const element = stage.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const bounds = selectionBounds(state.selection.start, { x: clientX - rect.left, y: clientY - rect.top });
    setSelectionBox(bounds);
    setSelected(nodesInSelection(current.nodes, bounds, state.viewport, state.selection.additive));
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch' && touchPoints.current.has(event.pointerId)) {
      touchPoints.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch.current && touchPoints.current.size >= 2) {
        const rect = event.currentTarget.getBoundingClientRect();
        const points = [...touchPoints.current.values()].slice(0, 2).map(point => ({ x: point.x - rect.left, y: point.y - rect.top })) as [{ x: number; y: number }, { x: number; y: number }];
        const viewport = pinchViewport(pinch.current.viewport, pinch.current.points, points);
        commit(value => ({ ...value, viewport }), false);
        event.preventDefault();
        return;
      }
    }
    const state = drag.current;
    if (!state || state.pointerId !== event.pointerId) return;
    if (state.kind === 'connection') { setConnectionPoint(worldPoint(event.clientX, event.clientY)); return; }
    if (state.kind === 'selection') { updateSelection(state, event.clientX, event.clientY); return; }
    const dx = event.clientX - state.startX, dy = event.clientY - state.startY;
    if (state.kind === 'pan') {
      if (state.tapToDismiss && !state.moved) {
        if (Math.hypot(dx, dy) < 5) return;
        state.moved = true;
      }
      commit(value => ({ ...value, viewport: { ...state.viewport, x: state.viewport.x + dx, y: state.viewport.y + dy } }), false);
    }
    else commit(value => ({ ...value, nodes: value.nodes.map(node => {
      const original = state.nodes!.find(item => item.id === node.id);
      const grid = (position: number) => Math.max(-999_000, Math.min(999_000, snap ? Math.round(position / 16) * 16 : position));
      return original ? { ...node, x: grid(original.x + dx / state.viewport.zoom), y: grid(original.y + dy / state.viewport.zoom) } : node;
    }) }), false);
  }
  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    touchPoints.current.delete(event.pointerId);
    if (pinch.current) {
      pinch.current = null;
      const remaining = [...touchPoints.current.entries()][0];
      drag.current = remaining && projectRef.current ? { kind: 'pan', pointerId: remaining[0], startX: remaining[1].x, startY: remaining[1].y, viewport: projectRef.current.viewport } : null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      return;
    }
    const state = drag.current;
    if (state && state.pointerId !== event.pointerId) return;
    if (state?.kind === 'selection') updateSelection(state, event.clientX, event.clientY);
    if (state?.kind === 'pan' && state.tapToDismiss && !state.moved && Math.hypot(event.clientX - state.startX, event.clientY - state.startY) < 5) {
      setSelected([]); setSelectedEdge(null); setConnecting(null); setNodeMenu(null); setPanel(null);
    }
    if (state?.kind === 'connection') {
      const input = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-canvas-input]');
      if (input?.dataset.canvasInput && state.sourceId) connect(state.sourceId, input.dataset.canvasInput);
      else if (state.sourceId && Math.hypot(event.clientX - state.startX, event.clientY - state.startY) > 5) {
        const target = document.elementFromPoint(event.clientX, event.clientY);
        if (!target?.closest('.bc-node,.bc-floating-ui')) {
          const rect = event.currentTarget.getBoundingClientRect();
          openNodeMenu({ x: event.clientX - rect.left, y: event.clientY - rect.top }, state.sourceId);
        }
      }
    }
    drag.current = null; setSelectionBox(null); setConnectionPoint(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function cancelPointer() {
    const state = drag.current;
    drag.current = null; setSelectionBox(null);
    if (state?.selection && state.selection.projectId === projectRef.current?.id) setSelected(state.selection.before);
    const captured = new Set([...touchPoints.current.keys(), ...(state ? [state.pointerId] : [])]);
    for (const id of captured) if (stage.current?.hasPointerCapture(id)) stage.current.releasePointerCapture(id);
    touchPoints.current.clear(); pinch.current = null; drag.current = null; setConnectionPoint(null); setConnecting(null);
  }
  function keyboard(event: KeyboardEvent<HTMLElement>) {
    const editing = (event.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]');
    if (event.key === 'Escape') { cancelPointer(); setSelectedEdge(null); setNodeMenu(null); setPanel(null); event.stopPropagation(); return; }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      finishRename();
      if (projectRef.current) void persist(projectRef.current, assetsRef.current).catch(() => {});
      return;
    }
    if (editing || (event.target as HTMLElement).closest('.bc-floating-ui,.bc-project-menu,.bc-project-actions')) return;
    if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); removeSelection(); }
    if (event.code === 'Space' && !(event.target as HTMLElement).closest('button,a,[role=button]')) { event.preventDefault(); setSpaceHand(true); }
    if (event.ctrlKey || event.metaKey) {
      if (event.key.toLowerCase() === 'd') { event.preventDefault(); duplicateSelection(); }
      if (event.key.toLowerCase() === 'z') { event.preventDefault(); undo(); }
      if (event.key.toLowerCase() === 'g') { event.preventDefault(); try { commit(value => event.shiftKey ? ungroupNodes(value, selected) : groupNodes(value, selected)); } catch (error) { setMessage(errorMessage(error)); } }
    }
  }

  function finishRename() {
    if (titleDraft === null) return;
    setTitleDraft(null);
    const title = titleDraft.trim();
    if (title && title !== projectRef.current?.title) commit(current => ({ ...current, title }));
  }

  async function goHome(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (busyRef.current) {
      event.preventDefault();
      setMessage('현재 작업 처리 후 홈으로 이동할 수 있어요.');
      return;
    }
    finishRename();
    const current = projectRef.current;
    const media = assetsRef.current;
    if (!current || (saveState === 'saved' && current === project && media === assets)) return;
    event.preventDefault();
    const href = event.currentTarget.href;
    busyRef.current = 'project';
    setBusy('project');
    try {
      await persist(current, media);
      if (projectRef.current !== current || assetsRef.current !== media) return;
      leavingForHome.current = true;
      window.location.assign(href);
    } catch {
      leavingForHome.current = false;
    } finally {
      if (!leavingForHome.current) {
        busyRef.current = null;
        setBusy(null);
      }
    }
  }

  async function switchProject(id: string) {
    if (busyRef.current || projectRef.current?.id === id) return;
    busyRef.current = 'project'; setBusy('project');
    try {
      if (projectRef.current) await persist(projectRef.current, assetsRef.current);
      const [next, media] = await Promise.all([loadProjectSnapshot(memberId, id), loadAssets(memberId, id)]);
      if (next) { adopt(next.project, media, next.revision); setMessage(''); }
    } catch (error) { setMessage(errorMessage(error)); }
    finally { busyRef.current = null; setBusy(null); }
  }
  async function importStudioDraft(draft: StudioDraft) {
    const current = projectRef.current;
    if (!current || busyRef.current || ownerRef.current !== memberId || saveState === 'conflict' || saveState === 'error') {
      throw new Error('현재 작업의 저장 상태를 확인해 주세요.');
    }
    const media = assetsRef.current;
    busyRef.current = 'project'; setBusy('project');
    try {
      if (saveState !== 'saved') await persist(current, media);
      if (projectRef.current !== current || ownerRef.current !== memberId || assetsRef.current !== media) throw new Error('작업이 변경됐습니다. 다시 시도해 주세요.');
      const next = draftProject(draft, stage.current?.clientWidth || 640, stage.current?.clientHeight || 600);
      try { await persist(next, []); }
      catch (error) {
        if (projectRef.current === current && ownerRef.current === memberId) setSaveState('saved');
        throw error;
      }
      if (ownerRef.current !== memberId) throw new Error('로그인 상태가 변경됐습니다.');
      adopt(next, [], storageRevisions.current.get(`${memberId}/${next.id}`) ?? null);
      setSelected([next.nodes[0].id]); setMessage('창작실 초안을 새 캔버스에 추가했습니다.');
    } finally { busyRef.current = null; setBusy(null); }
  }

  async function newProject() {
    if (busyRef.current) return;
    busyRef.current = 'project'; setBusy('project');
    try { if (projectRef.current) await persist(projectRef.current, assetsRef.current); adopt(createProject(), [], null); setMessage(''); }
    catch (error) { setMessage(errorMessage(error)); }
    finally { busyRef.current = null; setBusy(null); }
  }
  async function removeProject() {
    if (!project || busyRef.current || project.nodes.some(activeJob)) { setMessage('진행 중인 생성 결과를 먼저 확인해주세요.'); return; }
    const shared = cloud.isShared();
    if (!window.confirm(shared ? '이 캔버스와 기기에 저장된 미디어를 삭제하고 MCP 공유를 해제할까요?' : '이 기기에 저장된 캔버스와 미디어를 삭제할까요? 내려받은 작업 파일은 유지됩니다.')) return;
    busyRef.current = 'project'; setBusy('project');
    const cacheKey = `${memberId}/${project.id}`;
    try {
      await saveQueue.current.catch(() => {});
      const remaining = (await listProjects(memberId)).filter(row => row.id !== project.id);
      const first = remaining[0];
      const [next, media] = first ? await Promise.all([loadProjectSnapshot(memberId, first.id), loadAssets(memberId, first.id)]) : [null, [] as CanvasAsset[]];
      if (first && !next) throw new Error('다음 캔버스의 저장본을 확인하지 못했습니다. 잠시 후 다시 시도해주세요.');
      if (shared || cloud.isShared()) {
        if (!await cloud.sync('disable')) throw new Error('MCP 공유를 해제하지 못했습니다. 연결을 확인한 뒤 다시 삭제해주세요.');
      }
      await deleteProject(memberId, project.id, storageRevisions.current.get(cacheKey) ?? null);
      retiredProjects.current.add(cacheKey);
      setProjects(remaining);
      adopt(next?.project ?? createProject(), media, next?.revision ?? null);
    }
    catch (error) { if (error instanceof CanvasSaveConflictError) { storageConflicts.current.add(cacheKey); setSaveState('conflict'); } setMessage(errorMessage(error)); }
    finally { busyRef.current = null; setBusy(null); }
  }
  async function loadLatestProject() {
    const current = projectRef.current;
    if (!current || busyRef.current) return;
    if (current.nodes.some(activeJob)) { setMessage('진행 중인 생성 결과를 먼저 확인해주세요. 접수 기록을 보존하기 위해 최신 저장본은 생성 종료 후 불러올 수 있습니다.'); return; }
    if (!window.confirm('현재 화면의 작업을 파일로 보관했나요? 최신 저장본을 불러오면 현재 화면의 변경사항은 사라집니다.')) return;
    busyRef.current = 'project'; setBusy('project');
    try {
      await saveQueue.current.catch(() => {});
      const [snapshot, media] = await Promise.all([loadProjectSnapshot(memberId, current.id), loadAssets(memberId, current.id)]);
      if (!snapshot) throw new Error('다른 탭에서 저장본을 삭제했습니다. 현재 작업을 파일로 보관해주세요.');
      adopt(snapshot.project, media, snapshot.revision); setMessage('최신 저장본을 불러왔습니다.');
    } catch (error) { setMessage(errorMessage(error)); }
    finally { busyRef.current = null; setBusy(null); }
  }
  async function importFile(file?: File) {
    if (!file || busyRef.current) return;
    busyRef.current = 'import'; setBusy('import');
    try {
      if (projectRef.current) await persist(projectRef.current, assetsRef.current);
      const archive = await readArchive(file);
      const next = { ...archive.project, id: crypto.randomUUID(), updatedAt: new Date().toISOString() };
      await persist(next, archive.assets); adopt(next, archive.assets, storageRevisions.current.get(`${memberId}/${next.id}`) ?? null); setMessage('작업 파일을 새 캔버스로 가져왔습니다.');
    } catch (error) { setMessage(errorMessage(error)); }
    finally { busyRef.current = null; setBusy(null); }
  }
  async function exportFile() {
    if (!projectRef.current) return;
    try { const archive = await makeArchive(projectRef.current, assetsRef.current); downloadFile(archive, `${projectRef.current.title || '캔버스'}.bottopia.json`); }
    catch (error) { setMessage(errorMessage(error)); }
  }
  async function addFiles(files: File[], point?: { x: number; y: number }) {
    const current = projectRef.current;
    if (!current || !files.length || busyRef.current) return;
    const targetId = uploadTarget.current, referenceTargetId = uploadReferenceTarget.current;
    uploadTarget.current = null; uploadReferenceTarget.current = null;
    if (files.length + current.nodes.length > MAX_NODES) { setMessage('노드 개수 제한을 초과합니다. 파일을 나눠 추가해주세요.'); return; }
    busyRef.current = 'upload'; setBusy('upload');
    try {
      const media: CanvasAsset[] = [];
      for (const file of files) media.push(await inspectAsset(file));
      if (ownerRef.current !== memberId || projectRef.current?.id !== current.id) throw new Error('작업이 바뀌었습니다. 현재 캔버스에서 파일을 다시 추가해주세요.');
      const latest = projectRef.current;
      const base = point ?? screenToWorld({ x: 80, y: 100 }, latest.viewport);
      const target = latest.nodes.find(node => node.id === targetId);
      const referenceTarget = latest.nodes.find(node => node.id === referenceTargetId);
      if ((targetId && !target) || (referenceTargetId && !referenceTarget)) throw new Error('미디어를 추가할 노드가 삭제되었습니다. 노드를 다시 선택해주세요.');
      if (referenceTarget && media.some(asset => !canConnect(asset.kind, referenceTarget.kind))) throw new Error(referenceTarget.kind === 'image' ? '이미지 노드에는 이미지 참조를 추가해주세요.' : '이 파일을 선택한 노드의 참조로 연결할 수 없습니다.');
      let next: CanvasProject;
      let nextSelected: string[];
      if (referenceTarget) {
        const nodes = media.map((asset, index) => ({ ...createNode(asset.kind, referenceTarget.x - NODE_WIDTH - 120, referenceTarget.y + index * (NODE_HEIGHT + 40)), title: asset.name.slice(0, 100), assetIds: [asset.id], selectedAssetId: asset.id }));
        next = { ...latest, nodes: [...latest.nodes, ...nodes] };
        for (const node of nodes) next = connectNodes(next, node.id, referenceTarget.id);
        nextSelected = [referenceTarget.id];
      } else if (target && media.every(asset => asset.kind === target.kind)) {
        next = { ...latest, nodes: latest.nodes.map(node => node.id === target.id ? { ...node, assetIds: [...node.assetIds, ...media.map(asset => asset.id)], selectedAssetId: media[0].id } : node) };
        nextSelected = [target.id];
      } else {
        const nodes = media.map((asset, index) => ({ ...createNode(asset.kind, base.x + (index % 3) * (NODE_WIDTH + 32), base.y + Math.floor(index / 3) * (NODE_HEIGHT + 32)), title: asset.name.slice(0, 100), assetIds: [asset.id], selectedAssetId: asset.id }));
        next = { ...latest, nodes: [...latest.nodes, ...nodes] };
        nextSelected = nodes.map(node => node.id);
      }
      if (next.nodes.length > MAX_NODES) throw new Error('노드 개수 제한을 초과합니다. 파일을 나눠 추가해주세요.');
      putAssets([...assetsRef.current, ...media]);
      commit(() => next); setSelected(nextSelected);
      setMessage('미디어를 추가했습니다.');
    } catch (error) { setMessage(errorMessage(error)); }
    finally { busyRef.current = null; setBusy(null); }
  }
  async function dropMedia(event: DragEvent<HTMLDivElement>) {
    const files = Array.from(event.dataTransfer.files);
    if (!files.length && (event.target as Element).closest('input,textarea,[contenteditable=true]')) return;
    const url = files.length ? null : droppedImageUrl(event.dataTransfer);
    if (!files.length && !url) { if (event.dataTransfer.types.includes('text/uri-list')) event.preventDefault(); return; }
    event.preventDefault();
    if (busyRef.current) return;
    const currentProject = projectRef.current?.id;
    const point = worldPoint(event.clientX, event.clientY);
    uploadTarget.current = null; uploadReferenceTarget.current = null;
    if (files.length) { await addFiles(files, point); return; }
    busyRef.current = 'download'; setBusy('download');
    setMessage('이미지를 가져오는 중…');
    try {
      const file = await downloadDroppedImage(url!);
      if (projectRef.current?.id !== currentProject || ownerRef.current !== memberId) return;
      busyRef.current = null; setBusy(null);
      await addFiles([file], point);
    } catch (error) { setMessage(errorMessage(error)); }
    finally { if (busyRef.current === 'download') { busyRef.current = null; setBusy(null); } }
  }
  async function downloadAsset(asset: CanvasAsset) {
    try {
      const blob = asset.blob ?? await fetch(asset.remoteUrl!).then(response => { if (!response.ok) throw new Error('결과 파일을 읽지 못했습니다.'); return response.blob(); });
      if (!blob) throw new Error('파일을 찾을 수 없습니다.');
      downloadFile(blob, asset.name);
    } catch { if (asset.remoteUrl) window.open(asset.remoteUrl, '_blank', 'noopener,noreferrer'); else setMessage('파일을 내려받지 못했습니다.'); }
  }
  function splitScript(node: CanvasNode) {
    const scenes = node.text.split(/\n\s*\n/).map(text => text.trim()).filter(Boolean);
    if (!scenes.length) { setMessage('빈 줄로 구분한 장면 내용을 먼저 적어주세요.'); return; }
    if (scenes.length > 16 || (projectRef.current?.nodes.length ?? 0) + scenes.length * 2 > MAX_NODES) { setMessage('한 번에 최대 16개 장면을 나눌 수 있습니다. 캔버스의 노드 개수도 확인해주세요.'); return; }
    commit(value => {
      let next = value;
      scenes.forEach((text, index) => {
        const prompt = { ...createNode('text', node.x + NODE_WIDTH + 120, node.y + index * (NODE_HEIGHT + 72)), title: `장면 ${index + 1}`, text };
        const image = { ...createNode('image', node.x + 2 * (NODE_WIDTH + 120), node.y + index * (NODE_HEIGHT + 72)), title: `장면 ${index + 1} 이미지` };
        next = connectNodes({ ...next, nodes: [...next.nodes, prompt, image] }, prompt.id, image.id);
      });
      return next;
    });
    setMessage(`${scenes.length}개 장면으로 나눴습니다. 각 이미지 노드에서 설정을 확인하고 생성하세요.`);
  }
  async function cleanupReferences(node: CanvasNode) {
    if (busyRef.current || activeJob(node) || !node.job?.assetKeys?.length) return;
    busyRef.current = 'cleanup'; setBusy('cleanup');
    try {
      await deleteReferences(node.job.assetKeys);
      commit(value => ({ ...value, nodes: value.nodes.map(item => item.id === node.id && item.job?.startedAt === node.job?.startedAt ? { ...item, job: { ...item.job!, assetKeys: [] } } : item) }), false);
      setMessage('임시 참조 파일을 정리했습니다. 기기에 보관한 원본은 유지됩니다.');
    } catch (error) { setMessage(errorMessage(error)); }
    finally { busyRef.current = null; setBusy(null); }
  }
  function applyAgentPlan(plan: CanvasAgentPlan, prepareGeneration: boolean) {
    const current = projectRef.current;
    if (!current || ownerRef.current !== memberId || busyRef.current) throw new Error('현재 작업이 끝난 뒤 계획을 적용해주세요.');
    if (storageConflicts.current.has(`${memberId}/${current.id}`)) throw new CanvasSaveConflictError();
    const applied = applyCanvasAgentPlan(current, plan, models);
    if (prepareGeneration && (applied.generationNodeIds.length < 1 || applied.generationNodeIds.length > 4)) throw new Error('생성 준비는 한 번에 1~4개 노드까지 가능합니다.');
    if (prepareGeneration && applied.generationNodeIds.some(id => { const node = applied.project.nodes.find(item => item.id === id); return !node || !models.find(model => model.id === node.modelId)?.canGenerate; })) throw new Error('연결된 모델과 생성 권한을 확인해주세요. 노드 적용만 먼저 할 수 있습니다.');
    // The complete validated graph becomes one undoable edit. No provider call here.
    commit(() => applied.project);
    setSelected(applied.addedNodeIds.length ? applied.addedNodeIds : applied.generationNodeIds);
    const committed = projectRef.current!;
    setPreparedTargets(prepareGeneration ? { projectId: committed.id, updatedAt: committed.updatedAt, nodeIds: applied.generationNodeIds } : null);
    setAgentOpen(false);
    setMessage(prepareGeneration ? `${applied.generationNodeIds.length}개 노드를 준비했습니다. 크레딧과 입력을 확인한 뒤 생성해주세요.` : '계획을 캔버스에 적용했습니다. 생성 비용은 발생하지 않았습니다.');
  }

  async function generatePreparedTargets() {
    const preparation = preparedTargets;
    const current = projectRef.current;
    if (!preparation || !current || busyRef.current) return;
    try {
      if (preparation.projectId !== current.id || preparation.updatedAt !== current.updatedAt) throw new Error('캔버스가 바뀌었습니다. 현재 노드에서 입력을 확인하고 생성해주세요.');
      if (!creditBalance || creditError || !creditBalance.pricingConfigured) throw new Error('크레딧 잔액과 요율을 먼저 확인해주세요.');
      const targets = preparation.nodeIds.map(id => current.nodes.find(node => node.id === id));
      if (targets.length < 1 || targets.length > 4 || targets.some(node => !node || activeJob(node))) throw new Error('생성할 노드를 다시 확인해주세요.');
      if (Math.max(creditBalance.activeCount, current.nodes.filter(activeJob).length) + targets.length > 4) throw new Error('생성 작업은 최대 4개까지 진행할 수 있습니다.');
      let credits = 0;
      for (const node of targets as CanvasNode[]) {
        const model = models.find(item => item.id === node.modelId);
        if (!model?.canGenerate) throw new Error('생성 API와 모델 권한을 확인해주세요.');
        const input = collectInputs(current, node.id);
        if (!input.prompt.trim()) throw new Error('생성할 내용을 먼저 입력해주세요.');
        const media = input.assetIds.map(id => { const asset = assetsRef.current.find(item => item.id === id); if (!asset) throw new Error('참조 미디어를 다시 추가해주세요.'); return asset; });
        if (current.edges.filter(edge => edge.target === node.id).some(edge => { const source = current.nodes.find(item => item.id === edge.source); return source && !['text', 'script'].includes(source.kind) && !source.assetIds.length; })) throw new Error('연결된 참조를 먼저 완성해주세요. 아직 생성되지 않은 노드는 참조로 사용할 수 없습니다.');
        credits += quoteCredits({ operationId: node.id, modelId: node.modelId, prompt: input.prompt, aspectRatio: node.aspectRatio, resolution: node.resolution, durationSeconds: node.durationSeconds, generateAudio: node.generateAudio, references: media.map(asset => ({ kind: asset.kind, durationSeconds: asset.durationSeconds })) }, model.providerId, true).credits;
      }
      if (credits > creditBalance.available) throw new Error('사용 가능한 크레딧이 부족합니다.');
      if (!window.confirm(`${targets.length}개 생성에 ${credits.toLocaleString()}크레딧을 예약합니다. 생성할까요?`)) return;
      setPreparedTargets(null);
      for (const node of targets as CanvasNode[]) {
        if (projectRef.current?.id !== preparation.projectId) break;
        setSelected([node.id]);
        if (!await run(node.id, false)) break;
      }
    } catch (error) { setMessage(errorMessage(error)); }
  }

  async function run(nodeId = selected[0], confirmCredits = true): Promise<boolean> {
    const snapshot = projectRef.current;
    const node = snapshot?.nodes.find(item => item.id === nodeId);
    if (!snapshot || !node || busyRef.current || activeJob(node)) return false;
    if (storageConflicts.current.has(`${memberId}/${snapshot.id}`)) { setSaveState('conflict'); setMessage(new CanvasSaveConflictError().message); return false; }
    const model = models.find(item => item.id === node.modelId);
    if (!model?.canGenerate) { setMessage(model?.configurationNote ?? '이 모델의 API 연결과 생성 권한을 확인해주세요.'); return false; }
    let keys: string[] = [];
    let acceptedReceipt: string | null = null;
    let operationId: string | undefined;
    busyRef.current = node.id; setBusy(node.id); setMessage('');
    try {
      const input = collectInputs(snapshot, node.id);
      if (!input.prompt.trim()) throw new Error('생성할 내용을 입력해주세요.');
      const minPrompt = node.modelId === 'seedream-5-5' ? 5 : node.modelId === 'seedream-5-pro' ? 4 : 1;
      const maxPrompt = node.modelId === 'nano-banana-2-1' ? 20_000 : 5000;
      if (input.prompt.length < minPrompt || input.prompt.length > maxPrompt) throw new Error(`이 모델의 프롬프트는 ${minPrompt}~${maxPrompt.toLocaleString()}자로 입력해주세요.`);
      const refs = input.assetIds.map(id => { const asset = assetsRef.current.find(item => item.id === id); if (!asset) throw new Error('참조 미디어 파일을 다시 추가해주세요.'); return asset; });
      const incomingMedia = snapshot.edges.filter(edge => edge.target === node.id).map(edge => snapshot.nodes.find(item => item.id === edge.source)).filter(item => item && !['text', 'script'].includes(item.kind));
      if (incomingMedia.some(item => !item!.assetIds.length)) throw new Error('연결된 참조 노드에 미디어가 없습니다. 먼저 업로드하거나 생성해주세요.');
      estimateGenerationCost({ modelId: node.modelId, providerId: model.providerId, resolution: node.resolution, durationSeconds: node.durationSeconds, references: refs });
      if (!creditBalance || creditError || !creditBalance.pricingConfigured) throw new Error('크레딧 잔액과 요율을 먼저 확인해주세요.');
      if (Math.max(creditBalance.activeCount, snapshot.nodes.filter(activeJob).length) >= 4) throw new Error('생성 작업은 최대 4개까지 진행할 수 있습니다.');
      const cost = quoteCredits({ operationId: node.id, modelId: node.modelId, prompt: input.prompt, aspectRatio: node.aspectRatio, resolution: node.resolution, durationSeconds: node.durationSeconds, generateAudio: node.generateAudio, references: refs.map(asset => ({ kind: asset.kind, durationSeconds: asset.durationSeconds })) }, model.providerId, true);
      if (creditBalance.available < cost.credits) throw new Error('사용 가능한 크레딧이 부족합니다.');
      if (confirmCredits && !window.confirm(`1개 생성에 ${cost.credits.toLocaleString()}크레딧을 예약합니다. 생성할까요?`)) return false;
      await persist(snapshot, assetsRef.current);
      if (storageConflicts.current.has(`${memberId}/${snapshot.id}`)) throw new CanvasSaveConflictError();
      const uploaded = await uploadReferences(refs); keys = uploaded.assetKeys;
      if (storageConflicts.current.has(`${memberId}/${snapshot.id}`)) throw new CanvasSaveConflictError();
      operationId = crypto.randomUUID();
      const startedAt = new Date().toISOString();
      // A reload/closed tab must retain the lock even if the HTTP reply is lost.
      const pendingJob: CanvasJob = { receipt: '', operationId, state: 'unknown', startedAt, assetKeys: keys, message: '접수 여부를 확인 중입니다. 확인 전에는 다시 제출하지 않습니다.' };
      undoStack.current = [];
      commit(value => ({ ...value, nodes: value.nodes.map(item => item.id === node.id ? { ...item, job: pendingJob } : item) }), false);
      await persist(projectRef.current!, assetsRef.current);
      const result = await submitGeneration({ operationId, modelId: node.modelId, prompt: input.prompt, aspectRatio: node.aspectRatio, resolution: node.resolution, durationSeconds: node.durationSeconds, generateAudio: node.generateAudio, references: uploaded.references });
      acceptedReceipt = result.receipt;
      const job: CanvasJob = { receipt: result.receipt, operationId, receipts: [result.receipt], expectedCount: 1, assetKeys: keys, state: result.state, startedAt, pollAfterSeconds: result.pollAfterSeconds };
      undoStack.current = [];
      commit(value => ({ ...value, nodes: value.nodes.map(item => item.id === node.id ? { ...item, job } : item) }), false);
      await persist(projectRef.current!, assetsRef.current);
      return true;
    } catch (error) {
      const uncertain = error instanceof CanvasClientError && error.uncertain;
      const retained = error instanceof CanvasClientError && error.assetKeys.length ? error.assetKeys : keys;
      // An existing receipt must survive a subsequent local-save failure.
      const latest = projectRef.current?.nodes.find(item => item.id === node.id);
      const recovery = recoverRequestJob(latest?.job, acceptedReceipt, { receipt: '', ...(operationId ? { operationId } : {}), state: uncertain ? 'unknown' : 'failed', startedAt: new Date().toISOString(), message: uncertain ? `접수 결과 확인 필요. 자동 재시도하지 않습니다. ${errorMessage(error)}` : errorMessage(error), assetKeys: retained });
      if (!recovery.retained) {
        let remainingKeys = retained;
        if (!uncertain && retained.length) { try { await deleteReferences(retained); remainingKeys = []; } catch { /* Preserve keys for explicit cleanup. */ } }
        commit(value => ({ ...value, nodes: value.nodes.map(item => item.id === node.id ? { ...item, job: { ...recovery.job, assetKeys: remainingKeys } } : item) }), false);
        // A certain rejection must replace the pre-submit unknown checkpoint too.
        try { await persist(projectRef.current!, assetsRef.current); }
        catch (saveError) {
          setMessage(`${errorMessage(error)} 기기 저장도 완료하지 못했습니다. ${errorMessage(saveError)}`);
          return false;
        }
      }
      setMessage(errorMessage(error));
      return false;
    } finally { busyRef.current = null; setBusy(null); void refreshCredits(); }
  }

  if (!project || owner !== memberId) return <section className="bottopia-canvas bc-loading" aria-busy="true"><p>캔버스를 불러오는 중…</p></section>;
  const selectedAsset = selectedNode ? assetMap.get(selectedNode.selectedAssetId ?? selectedNode.assetIds.at(-1) ?? '') : undefined;
  const nodeMap = new Map(project.nodes.map(node => [node.id, node]));
  const saveLabel = { loading: '불러오는 중', dirty: '저장 대기', saving: '저장 중…', saved: '기기에 저장됨', error: '저장 실패', conflict: '저장 충돌' }[saveState];
  const composerWidth = Math.max(240, Math.min(635, stageSize.width - 24));
  const composerLeft = selectedNode ? Math.max(8, Math.min(stageSize.width - composerWidth - 8, project.viewport.x + (selectedNode.x + NODE_WIDTH / 2) * project.viewport.zoom - composerWidth / 2)) : 8;
  const composerTop = selectedNode ? Math.max(8, Math.min(stageSize.height - composerHeight - (stageSize.width <= 850 ? 130 : 78), project.viewport.y + (selectedNode.y + NODE_HEIGHT) * project.viewport.zoom + 12)) : 8;
  const contextLeft = selectedNode ? Math.max(8, Math.min(stageSize.width - 250, project.viewport.x + (selectedNode.x + NODE_WIDTH / 2) * project.viewport.zoom - 110)) : stageSize.width / 2 - 80;
  const contextTop = selectedNode ? Math.max(8, project.viewport.y + selectedNode.y * project.viewport.zoom - 42) : 12;
  const incoming = selectedNode ? project.edges.filter(edge => edge.target === selectedNode.id) : [];
  const menuSource = nodeMenu?.sourceId ? nodeMap.get(nodeMenu.sourceId) : undefined;
  const togglePanel = (next: Panel) => { setPanel(panel === next ? null : next); setNodeMenu(null); };
  const openUpload = (nodeId: string | null = null, asReference = false) => { uploadTarget.current = asReference ? null : nodeId; uploadReferenceTarget.current = asReference ? nodeId : null; mediaInput.current?.click(); };

  return <section className={`bottopia-canvas${busy === 'project' || busy === 'import' ? ' bc-project-loading' : ''}`} aria-busy={busy === 'project' || busy === 'import'} onPaste={event => { const files = Array.from(event.clipboardData.files); if (files.length) { event.preventDefault(); uploadTarget.current = null; uploadReferenceTarget.current = null; void addFiles(files); } }} onKeyDown={keyboard} onKeyUp={event => { if (event.code === 'Space') setSpaceHand(false); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSpaceHand(false); }}>
    {active && <DraftImport onImport={importStudioDraft} />}
    <header className="bc-project-bar">
      <a className="bc-home-link" href="/" aria-label="봇토피아 홈으로" title="홈으로" onClick={goHome}><span className="bc-brand-mark" aria-hidden="true">B</span></a>
      <button className="bc-tools-back" type="button" onClick={onOpenTools ?? (() => togglePanel('tools'))}><span>창작도구</span><CanvasIcon name="chevron" width="12" height="12" /></button>
      <span className="bc-project-divider" />
      <label className="bc-title-field" title="캔버스 이름 바꾸기">
        <span className="bc-sr-only">캔버스 이름</span>
        <input value={titleDraft ?? project.title} placeholder="이름 없는 캔버스" maxLength={160} disabled={busy === 'project' || busy === 'import'} onChange={event => setTitleDraft(event.target.value)} onBlur={finishRename} onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) { event.stopPropagation(); return; }
          if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); }
          if (event.key === 'Escape') { event.stopPropagation(); setTitleDraft(null); }
        }} />
        <CanvasIcon name="edit" width="13" height="13" />
      </label>
      <span className={`bc-save-state ${saveState}`} role="status" title="이 브라우저에 저장됩니다. 다른 기기로 옮길 때는 작업 파일을 내려받으세요.">{saveLabel}</span>
      <div className="bc-project-actions"><label><span className="bc-sr-only">저장한 작업 선택</span><select value={projects.some(row => row.id === project.id) ? project.id : ''} disabled={!!busy} onChange={event => void switchProject(event.target.value)}>{!projects.some(row => row.id === project.id) && <option value="">현재 작업</option>}{projects.map(row => <option key={row.id} value={row.id}>{row.title || '이름 없는 작업'}</option>)}</select></label>
        <details className="bc-project-menu"><summary aria-label="작업 메뉴"><CanvasIcon name="more" /></summary><div><button onClick={() => void newProject()} disabled={!!busy}>새 캔버스</button><button onClick={() => void persist(project, assets).catch(() => {})} disabled={!!busy}>지금 저장</button><button onClick={() => void exportFile()} disabled={!!busy}>작업 파일 내려받기</button><button onClick={() => importInput.current?.click()} disabled={!!busy}>작업 파일 가져오기</button><button className="bc-danger" onClick={() => void removeProject()} disabled={!!busy || project.nodes.some(activeJob)}>이 기기의 작업 삭제</button></div></details>
        <a className="bc-credit-balance" href="/credits" aria-label={creditBalance && !creditError ? `사용 가능 ${creditBalance.available}크레딧, 보류 ${creditBalance.reserved}크레딧. 내 크레딧 보기` : '내 크레딧 확인'} title={`생성 대기열은 최대 4개입니다.${creditBalance ? ` 보류 중 ${creditBalance.reserved.toLocaleString()}크레딧` : ''}`}>{creditError ? '크레딧 확인' : creditBalance ? `${creditBalance.available.toLocaleString()} 크레딧` : '크레딧…'}</a>
        <button className="bc-agent-toggle" type="button" aria-label="캔버스 에이전트" aria-expanded={agentOpen} aria-controls="bc-canvas-agent" onClick={event => { event.currentTarget.closest('.bottopia-canvas')?.querySelector('details.bc-project-menu[open]')?.removeAttribute('open'); setAgentOpen(value => !value); setNodeMenu(null); setPanel(null); }}><span aria-hidden="true">✦</span> 에이전트</button>
      </div>
    </header>
    <input ref={mediaInput} className="bc-file-input" type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/webm,audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/webm" multiple onChange={event => { void addFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
    <input ref={importInput} className="bc-file-input" type="file" accept=".json,.bottopia.json" onChange={event => { void importFile(event.target.files?.[0]); event.target.value = ''; }} />
    <div ref={stage} className={`bc-stage ${hand || spaceHand ? 'is-hand' : ''} ${connecting ? 'is-connecting' : ''}`} tabIndex={0} aria-label="노드 캔버스" onPointerDownCapture={captureTouch} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={cancelPointer} onLostPointerCapture={event => { if (drag.current?.pointerId === event.pointerId) cancelPointer(); }} onDoubleClick={event => { if (!(event.target as HTMLElement).closest('.bc-node,.bc-floating-ui,.bc-group')) { const rect = event.currentTarget.getBoundingClientRect(); openNodeMenu({ x: event.clientX - rect.left, y: event.clientY - rect.top }); } }} onContextMenu={event => { if (!(event.target as HTMLElement).closest('.bc-node,.bc-floating-ui,input,textarea,video,audio')) { event.preventDefault(); if (drag.current?.kind === 'pan') drag.current = null; const rect = event.currentTarget.getBoundingClientRect(); openNodeMenu({ x: event.clientX - rect.left, y: event.clientY - rect.top }); } }} onDragOver={event => { if (event.dataTransfer.types.includes('Files') || (event.dataTransfer.types.some(type => ['text/uri-list', 'text/plain'].includes(type)) && !(event.target as Element).closest('input,textarea,[contenteditable=true]'))) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; } }} onDrop={event => void dropMedia(event)}>
      {!project.nodes.length && <div className="bc-empty"><span className="bc-empty-title">아이디어를 연결해보세요</span><p>아래 ＋에서 노드를 추가하거나 파일을 놓아주세요.</p><button onClick={starter}>텍스트 → 이미지 → 영상으로 시작 <CanvasIcon name="chevron" width="13" height="13" /></button></div>}
      <div className="bc-world" style={{ transform: `translate(${project.viewport.x}px,${project.viewport.y}px) scale(${project.viewport.zoom})` }}>
        <svg className="bc-edges" width="1" height="1" aria-label="노드 연결선">
          {showEdges && project.edges.map(edge => {
            const source = nodeMap.get(edge.source), target = nodeMap.get(edge.target);
            if (!source || !target) return null;
            const sx = source.x + NODE_WIDTH, sy = source.y + NODE_PORT_Y, tx = target.x, ty = target.y + NODE_PORT_Y, bend = Math.max(70, Math.abs(tx - sx) / 2);
            const d = `M ${sx} ${sy} C ${sx + bend} ${sy},${tx - bend} ${ty},${tx} ${ty}`;
            return <g key={edge.id} className={selectedEdge === edge.id ? 'is-selected' : ''}><path className="bc-edge-line" d={d} /><path className="bc-edge-hit" d={d} tabIndex={0} role="button" aria-label={`${source.title}에서 ${target.title} 연결 선택`} onClick={event => { event.stopPropagation(); setSelectedEdge(edge.id); setSelected([]); }} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); setSelectedEdge(edge.id); setSelected([]); } }} /></g>;
          })}
          {connecting && connectionPoint && nodeMap.has(connecting) && <path className="bc-edge-draft" d={`M ${nodeMap.get(connecting)!.x + NODE_WIDTH} ${nodeMap.get(connecting)!.y + NODE_PORT_Y} C ${nodeMap.get(connecting)!.x + NODE_WIDTH + 80} ${nodeMap.get(connecting)!.y + NODE_PORT_Y},${connectionPoint.x - 80} ${connectionPoint.y},${connectionPoint.x} ${connectionPoint.y}`} />}
        </svg>
        {project.groups.map(group => {
          const members = project.nodes.filter(node => node.groupId === group.id);
          if (!members.length) return null;
          const left = Math.min(...members.map(node => node.x)) - 20, top = Math.min(...members.map(node => node.y)) - 32;
          return <div key={group.id} className="bc-group" style={{ left, top, width: Math.max(...members.map(node => node.x + NODE_WIDTH)) - left + 20, height: Math.max(...members.map(node => node.y + NODE_HEIGHT)) - top + 20 }}><button onClick={() => setSelected(members.map(node => node.id))}>{group.title} <small>{members.length}</small></button></div>;
        })}
        {project.nodes.map(node => {
          const tool = TOOLS.find(item => item.kind === node.kind)!;
          const asset = assetMap.get(node.selectedAssetId ?? node.assetIds.at(-1) ?? '');
          return <article key={node.id} data-node-id={node.id} data-kind={node.kind} className={`bc-node ${selected.includes(node.id) ? 'is-selected' : ''} ${connecting === node.id ? 'is-source' : ''}`} style={{ left: node.x, top: node.y, width: NODE_WIDTH, height: NODE_HEIGHT }} onClick={event => { event.stopPropagation(); if (!(event.target as HTMLElement).closest('button,input,textarea,audio,video,.bc-node-header')) { setSelected(event.shiftKey ? selected.includes(node.id) ? selected.filter(id => id !== node.id) : [...selected, node.id] : [node.id]); setSelectedEdge(null); setNodeMenu(null); } }}>
            <header className="bc-node-header" onPointerDown={event => nodePointerDown(event, node)}><CanvasIcon name={node.kind} width="13" height="13" /><strong>{node.title || tool.label}</strong><span className={`bc-node-status ${node.job?.state ?? ''}`}>{busy === node.id ? '접수 중' : node.job ? JOB_LABELS[node.job.state] : node.kind === 'image' || node.kind === 'video' ? node.resolution : tool.label}</span></header>
            {node.kind === 'image' || node.kind === 'video' ? <button style={{ top: NODE_PORT_Y - 10 }} className="bc-port bc-input" data-canvas-input={node.id} aria-label={`${node.title} 입력 연결`} onPointerDown={event => event.stopPropagation()} onClick={() => { if (connecting) connect(connecting, node.id); else { setSelected([node.id]); setMessage('참조 노드의 오른쪽 ＋에서 이 ＋까지 연결하세요.'); } }}><CanvasIcon name="add" width="12" height="12" /></button> : null}
            <button style={{ top: NODE_PORT_Y - 10 }} className="bc-port bc-output" aria-label={`${node.title} 출력 연결`} aria-pressed={connecting === node.id} onPointerDown={event => { event.stopPropagation(); event.preventDefault(); setSelected([node.id]); setNodeMenu(null); setConnecting(node.id); setConnectionPoint(worldPoint(event.clientX, event.clientY)); drag.current = { kind: 'connection', sourceId: node.id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, viewport: project.viewport }; stage.current?.setPointerCapture(event.pointerId); }} onClick={event => { if (event.detail === 0) { setConnecting(node.id); setSelected([node.id]); setMessage('연결할 노드의 왼쪽 ＋를 선택하세요.'); } }}><CanvasIcon name="add" width="12" height="12" /></button>
            <div className="bc-node-body" onDoubleClick={event => { if (!['text', 'script'].includes(node.kind) && !asset) { event.stopPropagation(); openUpload(node.id); } }}>{node.kind === 'text' || node.kind === 'script' ? <textarea aria-label={`${node.title} 내용`} placeholder={node.kind === 'script' ? '장면과 대사, 흐름을 적어보세요…' : '어떤 장면을 만들까요?'} maxLength={32000} value={node.text} onFocus={() => setSelected([node.id])} onChange={event => updateNode(node.id, { text: event.target.value })} onPointerDown={event => event.stopPropagation()} /> : <MediaPreview asset={asset} kind={node.kind} />}</div>
          </article>;
        })}
      </div>

      {selectionBox && <div className="bc-selection-box" aria-hidden="true" style={{ left: selectionBox.x, top: selectionBox.y, width: selectionBox.width, height: selectionBox.height }} />}

      {(selected.length > 0 || selectedEdge) && <div className="bc-contextbar bc-floating-ui" aria-label="선택 항목 도구" style={{ left: contextLeft, top: contextTop }}>{selected.length > 0 && <><span>{selected.length > 1 ? `${selected.length}개 선택` : TOOLS.find(tool => tool.kind === selectedNode?.kind)?.label}</span><button title="복제 · ⌘/Ctrl D" aria-label="선택 노드 복제" onClick={duplicateSelection}><CanvasIcon name="duplicate" width="15" height="15" /></button>{selected.length > 1 && <button title="그룹 만들기" aria-label="선택 노드 그룹 만들기" onClick={() => { try { commit(value => groupNodes(value, selected)); } catch (error) { setMessage(errorMessage(error)); } }}><CanvasIcon name="group" width="15" height="15" /></button>}{selected.some(id => nodeMap.get(id)?.groupId) && <button onClick={() => commit(value => ungroupNodes(value, selected))} title="그룹 해제">해제</button>}{selectedAsset && <button title="선택 미디어 내려받기" aria-label="선택 미디어 내려받기" onClick={() => void downloadAsset(selectedAsset)}><CanvasIcon name="download" width="15" height="15" /></button>}</>}<button className="bc-danger" title="선택 항목 삭제" aria-label="선택 항목 삭제" onClick={removeSelection}><CanvasIcon name="trash" width="15" height="15" /></button></div>}

      {selectedNode && !connectionPoint && <div ref={composer} className="bc-composer bc-floating-ui" aria-label="선택한 노드 설정" style={{ width: composerWidth, left: composerLeft, top: composerTop }}>
        {(selectedNode.kind === 'image' || selectedNode.kind === 'video') && <div className="bc-ref-strip" aria-label="연결한 참조">
          <button className="bc-add-reference" onClick={() => openUpload(selectedNode.id, true)} title="참조 미디어 추가"><CanvasIcon name="upload" width="15" height="15" /><span>미디어</span></button>
          {incoming.map(edge => { const source = nodeMap.get(edge.source); if (!source) return null; const asset = assetMap.get(source.selectedAssetId ?? source.assetIds.at(-1) ?? ''); return <div className={`bc-ref-chip ${asset?.kind === 'image' ? 'has-thumb' : ''}`} key={edge.id} title={source.title}>{asset?.kind === 'image' && <span className="bc-ref-thumb"><MediaPreview asset={asset} /></span>}<CanvasIcon name={source.kind} width="12" height="12" /><span>{source.title}</span><button aria-label={`${source.title} 연결 해제`} title="연결 해제" onClick={() => commit(value => ({ ...value, edges: value.edges.filter(item => item.id !== edge.id) }))}><CanvasIcon name="close" width="11" height="11" /></button></div>; })}
          {!incoming.length && <small>노드를 연결하면 참조로 사용합니다</small>}
        </div>}
        <label className="bc-prompt"><span className="bc-sr-only">{selectedNode.kind === 'text' || selectedNode.kind === 'script' ? '노드 내용' : '프롬프트'}</span><textarea rows={3} maxLength={32000} value={selectedNode.text} placeholder={selectedNode.kind === 'audio' ? '오디오 메모를 적어주세요. 파일은 미디어 추가로 넣을 수 있어요.' : '어떤 장면을 만들고 싶으세요?'} onChange={event => updateNode(selectedNode.id, { text: event.target.value })} /></label>
        <div className="bc-composer-footer">
          {selectedNode.kind === 'image' || selectedNode.kind === 'video' ? <>
            <label className="bc-inline-field bc-model-field"><span className="bc-sr-only">모델</span><select aria-label="모델" disabled={!!busy || activeJob(selectedNode)} value={selectedNode.modelId} onChange={event => { const model = models.find(item => item.id === event.target.value); if (model) updateNode(selectedNode.id, { modelId: model.id, resolution: model.id === 'seedream-5-pro' || model.id === 'seedream-5-5' ? '2K' : model.resolutions.includes(selectedNode.resolution) ? selectedNode.resolution : model.resolutions[0], aspectRatio: model.aspectRatios.includes(selectedNode.aspectRatio) ? selectedNode.aspectRatio : model.aspectRatios[0] }); }}>{models.filter(model => model.kind === selectedNode.kind).map(model => <option key={model.id} value={model.id}>{model.label}</option>)}</select></label>
            <label className="bc-inline-field"><span className="bc-sr-only">비율</span><select aria-label="비율" value={selectedNode.aspectRatio} disabled={!!busy || activeJob(selectedNode)} onChange={event => updateNode(selectedNode.id, { aspectRatio: event.target.value })}>{selectedModel?.aspectRatios.map(ratio => <option key={ratio} value={ratio}>{ratio === 'auto' ? '자동' : ratio === 'adaptive' ? '적응형' : ratio}</option>)}</select></label>
            <label className="bc-inline-field"><span className="bc-sr-only">해상도</span><select aria-label="해상도" value={selectedNode.resolution} disabled={!!busy || activeJob(selectedNode)} onChange={event => updateNode(selectedNode.id, { resolution: event.target.value })}>{selectedModel?.resolutions.map(resolution => <option key={resolution}>{resolution}</option>)}</select></label>
            {selectedNode.kind === 'video' && <><details className="bc-duration-field"><summary aria-label="영상 길이 선택">{selectedNode.durationSeconds}s <span aria-hidden="true">⌄</span></summary><div><label htmlFor="bc-duration">영상 길이 <output>{selectedNode.durationSeconds}초</output></label><input id="bc-duration" aria-label="영상 길이" aria-valuetext={`${selectedNode.durationSeconds}초`} type="range" min={selectedModel?.minDuration ?? 4} max={selectedModel?.maxDuration ?? 30} step="1" disabled={!!busy || activeJob(selectedNode)} value={selectedNode.durationSeconds} onChange={event => { const value = Number(event.target.value); if (Number.isInteger(value) && value >= (selectedModel?.minDuration ?? 4) && value <= (selectedModel?.maxDuration ?? 30)) updateNode(selectedNode.id, { durationSeconds: value }); }} /><span className="bc-duration-bounds"><span>{selectedModel?.minDuration ?? 4}초</span><span>{selectedModel?.maxDuration ?? 30}초</span></span></div></details><label className="bc-audio-check" title="영상 오디오 생성"><input type="checkbox" aria-label="영상에 오디오 생성" checked={selectedNode.generateAudio} disabled={!!busy || activeJob(selectedNode)} onChange={event => updateNode(selectedNode.id, { generateAudio: event.target.checked })} /><CanvasIcon name="audio" width="14" height="14" /></label></>}
            {estimatedCredits !== null && <span className="bc-credit-cost" title="1개 생성에 사용하는 크레딧">{estimatedCredits} C</span>}
            <button className="bc-run" aria-label="1개 생성하기" title="크레딧을 확인하고 생성합니다" disabled={saveState === 'conflict' || !!busy || activeJob(selectedNode) || !selectedModel?.canGenerate || !!estimateError || estimatedCredits === null || !creditBalance || creditError || creditBalance.available < estimatedCredits || !inputs.prompt.trim()} onClick={() => void run()}>{busy === selectedNode.id || activeJob(selectedNode) ? <span className="bc-working-dot" /> : <CanvasIcon name="arrow" width="21" height="21" />}</button>
          </> : <><span className="bc-local-note">{selectedNode.kind === 'audio' ? '내 오디오 파일' : '직접 작성 · 생성 비용 없음'}</span>{selectedNode.kind === 'script' && <button className="bc-small-action" onClick={() => splitScript(selectedNode)}>장면 나누기</button>}{selectedNode.kind === 'audio' && <button className="bc-small-action" onClick={() => openUpload(selectedNode.id)}><CanvasIcon name="upload" width="13" height="13" />미디어 추가</button>}</>}
          <details className="bc-node-options"><summary aria-label="노드 상세 설정"><CanvasIcon name="more" width="17" height="17" /></summary><div><label className="bc-field">이름<input value={selectedNode.title} maxLength={160} onChange={event => updateNode(selectedNode.id, { title: event.target.value })} /></label>{selectedNode.kind !== 'text' && selectedNode.kind !== 'script' && <button onClick={() => openUpload(selectedNode.id)}>미디어 추가</button>}{selectedNode.assetIds.length > 0 && <><label className="bc-field">미디어 · 결과<select value={selectedAsset?.id ?? ''} onChange={event => updateNode(selectedNode.id, { selectedAssetId: event.target.value })}>{selectedNode.assetIds.map((id, index) => <option key={id} value={id}>{index + 1}. {assetMap.get(id)?.name ?? '파일을 찾을 수 없음'}</option>)}</select></label>{selectedAsset && <button onClick={() => void downloadAsset(selectedAsset)}><CanvasIcon name="download" width="14" height="14" />원본 내려받기</button>}{selectedAsset?.remoteUrl && !selectedAsset.blob && <small>결과 주소가 만료되기 전에 원본을 보관하세요.</small>}</>}{selectedNode.job?.assetKeys?.length && !activeJob(selectedNode) ? <button disabled={!!busy} onClick={() => void cleanupReferences(selectedNode)}>임시 참조 파일 정리</button> : null}<small>이 작업은 내 기기에 저장됩니다.<br />포트폴리오에 자동 게시되지 않습니다.</small></div></details>
        </div>
        {estimateError && <p className="bc-model-note">{estimateError}</p>}
        {selectedModel?.canGenerate && estimatedCredits !== null && creditBalance && estimatedCredits > creditBalance.available && <p className="bc-model-note">사용 가능한 크레딧이 부족합니다. <a href="/credits">내 크레딧 보기</a></p>}
        {selectedNode.job && <div className={`bc-job ${selectedNode.job.state}`} role="status"><strong>{JOB_LABELS[selectedNode.job.state]}</strong>{selectedNode.job.message && <span>{selectedNode.job.message}</span>}{selectedNode.job.state === 'unknown' && !selectedNode.job.receipt && <span>접수 확인 전에는 다시 생성할 수 없어요. <a href="/credits">크레딧 작업 내역</a>을 확인하고 운영자에게 작업 번호를 전달해주세요.</span>}</div>}
      </div>}

      {nodeMenu && <div className="bc-add-menu bc-floating-ui" role="menu" aria-label={menuSource ? '연결할 노드 추가' : '노드 추가'} style={{ left: Math.max(8, Math.min(stageSize.width - 238, nodeMenu.x)), top: Math.max(8, Math.min(stageSize.height - 326, nodeMenu.y)) }}><div className="bc-popup-heading"><span>{menuSource ? '이어서 만들기' : '노드 추가'}</span><button aria-label="노드 추가 메뉴 닫기" onClick={() => { setNodeMenu(null); setConnecting(null); }}><CanvasIcon name="close" width="13" height="13" /></button></div>{TOOLS.filter(tool => !menuSource || canConnect(menuSource.kind, tool.kind)).map(tool => <button key={tool.kind} role="menuitem" onClick={() => createFromMenu(tool.kind)}><CanvasIcon name={tool.kind} /><span>{tool.label}</span><CanvasIcon name="add" width="13" height="13" /></button>)}{!menuSource && <><hr /><button role="menuitem" disabled={!!busy} onClick={() => { setNodeMenu(null); openUpload(); }}><CanvasIcon name="upload" /><span>미디어 업로드</span></button></>}<small>{menuSource ? '새 노드가 자동으로 연결됩니다' : '빈 공간을 두 번 눌러도 추가할 수 있어요'}</small></div>}

      {panel && <section className={`bc-popup bc-floating-ui bc-popup-${panel}`} aria-label={panel === 'history' ? '이 작업의 미디어 기록' : panel === 'tools' ? '캔버스 도구' : panel === 'view' ? '보기 설정' : panel === 'shortcuts' ? '단축키' : '캔버스 가이드'}><div className="bc-popup-heading"><strong>{panel === 'history' ? '이 작업의 미디어' : panel === 'tools' ? '캔버스 도구' : panel === 'view' ? '보기' : panel === 'shortcuts' ? '단축키' : '캔버스 사용법'}</strong><button aria-label="패널 닫기" onClick={() => setPanel(null)}><CanvasIcon name="close" width="14" height="14" /></button></div>
        {panel === 'view' ? <><div className="bc-zoom-row"><button aria-label="축소" onClick={() => zoomAt(1 / 1.2)}>−</button><span>{Math.round(project.viewport.zoom * 100)}%</span><button aria-label="확대" onClick={() => zoomAt(1.2)}>＋</button></div><button onClick={() => zoomAt(1 / project.viewport.zoom)}>100%로 보기</button><button onClick={fitAll}>전체 노드 맞추기</button></> : panel === 'history' ? <>{assets.length ? <div className="bc-history-grid">{assets.map(asset => <button key={asset.id} title={`${asset.name} · 클릭하여 노드로 추가`} onClick={() => { const node = { ...createNode(asset.kind, screenToWorld({ x: stageSize.width / 2, y: stageSize.height / 2 }, project.viewport).x, screenToWorld({ x: stageSize.width / 2, y: stageSize.height / 2 }, project.viewport).y), title: asset.name.slice(0, 100), assetIds: [asset.id], selectedAssetId: asset.id }; if (project.nodes.length >= MAX_NODES) { setMessage(`노드는 최대 ${MAX_NODES}개까지 추가할 수 있습니다.`); return; } commit(value => ({ ...value, nodes: [...value.nodes, node] })); setSelected([node.id]); setPanel(null); }}>{asset.kind === 'image' ? <MediaPreview asset={asset} /> : <CanvasIcon name={asset.kind} width="28" height="28" />}<span>{asset.name}</span></button>)}</div> : <p>추가하거나 생성한 미디어가 여기에 모입니다.</p>}<small>이 기기에 저장한 현재 작업의 파일입니다. 선택하면 새 노드로 추가합니다.</small></> : panel === 'tools' ? <><button onClick={undo} disabled={!undoStack.current.length || !!busy || project.nodes.some(activeJob)}><CanvasIcon name="undo" />실행 취소</button><button onClick={arrangeNodes} disabled={!project.nodes.length}><CanvasIcon name="arrange" />노드 정리</button><button onClick={() => { setPanel(null); openUpload(); }} disabled={!!busy}><CanvasIcon name="upload" />미디어 업로드</button><button onClick={() => void exportFile()} disabled={!!busy}><CanvasIcon name="download" />작업 파일 내려받기</button><button onClick={() => importInput.current?.click()} disabled={!!busy}>작업 파일 가져오기</button><button onClick={() => void newProject()} disabled={!!busy}>새 캔버스</button></> : panel === 'shortcuts' ? <dl className="bc-shortcuts"><div><dt>화면 이동</dt><dd>Space + 드래그</dd></div><div><dt>확대 · 축소</dt><dd>⌘/Ctrl + 스크롤</dd></div><div><dt>여러 노드 선택</dt><dd>바탕 드래그 · Shift + 클릭</dd></div><div><dt>복제</dt><dd>⌘/Ctrl D</dd></div><div><dt>실행 취소</dt><dd>⌘/Ctrl Z</dd></div><div><dt>그룹 · 해제</dt><dd>⌘/Ctrl G · + Shift</dd></div><div><dt>저장</dt><dd>⌘/Ctrl S</dd></div><div><dt>삭제 · 연결 취소</dt><dd>Delete · Esc</dd></div></dl> : <ol className="bc-guide"><li><strong>노드를 추가하세요</strong><p>하단 ＋에서 텍스트, 이미지, 영상, 오디오, 스크립트를 선택하세요. 파일을 끌어 넣거나 붙여넣을 수도 있어요.</p></li><li><strong>아이디어와 참조를 연결하세요</strong><p>오른쪽 ＋를 다음 노드의 왼쪽 ＋까지 끌어주세요. 빈 공간에 놓으면 연결할 노드를 바로 만들 수 있어요.</p></li><li><strong>선택한 노드 아래에서 완성하세요</strong><p>프롬프트와 모델을 확인하고 ↑를 누르면 한 개를 생성합니다. 유료 요청은 생성 버튼을 누를 때만 전송돼요.</p></li><li><strong>작업을 보관하세요</strong><p>기기에 자동 저장됩니다. 다른 기기로 옮기기 전에는 작업 메뉴에서 파일을 내려받으세요.</p></li></ol>}
      </section>}

      {showMinimap && <div className="bc-minimap bc-floating-ui"><CanvasMinimap project={project} width={stageSize.width} height={stageSize.height} onNavigate={world => commit(value => ({ ...value, viewport: { ...value.viewport, x: stageSize.width / 2 - world.x * value.viewport.zoom, y: stageSize.height / 2 - world.y * value.viewport.zoom } }), false)} /></div>}
      <nav className="bc-view-dock bc-floating-ui" aria-label="캔버스 보기 도구"><button className="bc-zoom-button" title="확대 · 축소" onClick={() => togglePanel('view')} aria-expanded={panel === 'view'}>{Math.round(project.viewport.zoom * 100)}%<span>⌄</span></button><button title="노드 정리" aria-label="노드 정리" onClick={arrangeNodes} disabled={!project.nodes.length}><CanvasIcon name="arrange" width="16" height="16" /></button><button title="미니맵" aria-label="미니맵" aria-pressed={showMinimap} onClick={() => setShowMinimap(value => !value)}><CanvasIcon name="map" width="16" height="16" /></button><button title={showEdges ? '연결선 숨기기' : '연결선 보기'} aria-label={showEdges ? '연결선 숨기기' : '연결선 보기'} aria-pressed={!showEdges} onClick={() => setShowEdges(value => !value)}><CanvasIcon name="edge" width="16" height="16" /></button><button title="격자에 맞추기" aria-label="격자에 맞추기" aria-pressed={snap} onClick={() => setSnap(value => !value)}><CanvasIcon name="snap" width="16" height="16" /></button></nav>
      <nav className="bc-tool-dock bc-floating-ui" aria-label="캔버스 도구 모음"><button className="bc-add-button" title="노드 추가" aria-label="노드 추가" aria-expanded={!!nodeMenu} onClick={() => nodeMenu ? setNodeMenu(null) : openNodeMenu()}><CanvasIcon name="add" width="21" height="21" /></button><span className="bc-dock-separator" /><button title="선택 도구" aria-label="선택 도구" aria-pressed={!hand} onClick={() => setHand(false)}><CanvasIcon name="select" /></button><button title="손 도구 · Space" aria-label="손 도구" aria-pressed={hand} onClick={() => setHand(value => !value)}><CanvasIcon name="hand" /></button><span className="bc-dock-separator" /><button title="미디어 기록" aria-label="미디어 기록" aria-expanded={panel === 'history'} onClick={() => togglePanel('history')}><CanvasIcon name="history" /></button><button title="도구" aria-label="캔버스 도구" aria-expanded={panel === 'tools'} onClick={() => togglePanel('tools')}><CanvasIcon name="tools" /></button><button title="단축키" aria-label="단축키" aria-expanded={panel === 'shortcuts'} onClick={() => togglePanel('shortcuts')}><CanvasIcon name="keyboard" /></button><button title="가이드" aria-label="캔버스 가이드" aria-expanded={panel === 'guide'} onClick={() => togglePanel('guide')}><CanvasIcon name="guide" /></button></nav>
      {connecting && !nodeMenu && <div className="bc-connection-hint">왼쪽 ＋에 연결하거나 빈 곳에 놓아주세요 <kbd>Esc</kbd></div>}
      {(message || saveState === 'conflict') && <div className="bc-message bc-floating-ui" role="status" style={saveState === 'conflict' ? { flexDirection: 'column' } : undefined}><span>{saveState === 'conflict' ? new CanvasSaveConflictError().message + (project.nodes.some(activeJob) ? ' 진행 중인 생성은 결과를 확인한 뒤 최신본을 불러올 수 있습니다.' : '') : message}</span>{saveState === 'conflict' ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}><button style={{ width: 'auto', minHeight: 28 }} onClick={() => void exportFile()}>현재 작업 내려받기</button><button style={{ width: 'auto', minHeight: 28 }} disabled={!!busy || project.nodes.some(activeJob)} onClick={() => void loadLatestProject()}>최신 저장본 불러오기</button></div> : <button aria-label="알림 닫기" onClick={() => setMessage('')}><CanvasIcon name="close" width="14" height="14" /></button>}</div>}
      {preparedTargets && !agentOpen && <div className="bc-generation-review bc-floating-ui" role="region" aria-label="에이전트 생성 준비"><span>{preparedTargets.nodeIds.length}개 노드 · 최대 4개 대기열</span><button type="button" disabled={!!busy || !models.some(model => model.canGenerate) || project.updatedAt !== preparedTargets.updatedAt} onClick={() => void generatePreparedTargets()}>크레딧 확인 후 생성</button><button type="button" aria-label="생성 준비 취소" onClick={() => setPreparedTargets(null)}>×</button></div>}
      <CanvasAgentPanel key={`${memberId}/${project.id}`} memberId={memberId} open={agentOpen} project={project} selectedIds={selected} models={models} cloud={cloud} siteToolsEnabled={siteToolsProject === project.id} onToggleSiteTools={toggleSiteTools} onClose={() => setAgentOpen(false)} onApply={applyAgentPlan} />
    </div>
  </section>;
}
