import { connectNodes, createNode, MAX_NODES, NODE_HEIGHT, NODE_WIDTH } from './graph.ts';
import type { CanvasKind, CanvasModel, CanvasNode, CanvasProject } from './types.ts';

export type CanvasAgentMessage = { role: 'user' | 'assistant'; text: string };
export type CanvasAgentContext = {
  projectId: string; updatedAt: string; selectedIds: string[];
  nodes: Array<Pick<CanvasNode, 'id' | 'kind' | 'title' | 'text' | 'modelId' | 'aspectRatio' | 'resolution' | 'durationSeconds' | 'generateAudio'> & { hasMedia: boolean; active: boolean }>;
  edges: Array<{ source: string; target: string }>;
};
type NodeSettings = { title?: string; text?: string; modelId?: string; aspectRatio?: string; resolution?: string; durationSeconds?: number; generateAudio?: boolean };
export type CanvasAgentPlan = {
  projectId: string; updatedAt: string; summary: string;
  nodes: Array<NodeSettings & { ref: string; kind: Exclude<CanvasKind, 'audio'> }>;
  updates: Array<NodeSettings & { ref: string }>;
  edges: Array<{ source: string; target: string }>;
  generate: string[];
};
export type AppliedCanvasAgentPlan = { project: CanvasProject; addedNodeIds: string[]; generationNodeIds: string[] };

const REF = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/;
const SETTINGS = ['title', 'text', 'modelId', 'aspectRatio', 'resolution', 'durationSeconds', 'generateAudio'];
function object(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !keys.includes(key))) throw new Error('에이전트가 제안한 작업 형식을 확인하지 못했습니다.');
  return value as Record<string, unknown>;
}
function text(value: unknown, limit: number, empty = true): string {
  if (typeof value !== 'string' || value.length > limit || (!empty && !value.trim())) throw new Error('에이전트 작업의 글자 수와 내용을 확인해주세요.');
  return value;
}
function ref(value: unknown): string {
  const result = text(value, 128, false);
  if (!REF.test(result)) throw new Error('에이전트가 지정한 노드를 확인하지 못했습니다.');
  return result;
}
function list(value: unknown, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) throw new Error('한 번에 적용할 에이전트 작업 수를 줄여주세요.');
  return value;
}
function settings(value: Record<string, unknown>): NodeSettings {
  const out: NodeSettings = {};
  if (value.title !== undefined) out.title = text(value.title, 160);
  if (value.text !== undefined) out.text = text(value.text, 12000);
  for (const key of ['modelId', 'aspectRatio', 'resolution'] as const) if (value[key] !== undefined) out[key] = text(value[key], 100, false);
  if (value.durationSeconds !== undefined) {
    if (!Number.isSafeInteger(value.durationSeconds) || Number(value.durationSeconds) < 4 || Number(value.durationSeconds) > 30) throw new Error('영상 길이는 4~30초로 준비해주세요.');
    out.durationSeconds = Number(value.durationSeconds);
  }
  if (value.generateAudio !== undefined) {
    if (typeof value.generateAudio !== 'boolean') throw new Error('오디오 생성 설정을 확인해주세요.');
    out.generateAudio = value.generateAudio;
  }
  return out;
}

/** Send only bounded text/settings, never asset URLs, original files, job receipts or credentials. */
export function buildCanvasAgentContext(project: CanvasProject, selectedIds: readonly string[]): CanvasAgentContext {
  const selection = new Set(selectedIds);
  const incoming = new Set(project.edges.filter(edge => selection.has(edge.target)).map(edge => edge.source));
  const selected = project.nodes.filter(node => selection.has(node.id)).slice(-16);
  const related = project.nodes.filter(node => !selection.has(node.id) && incoming.has(node.id));
  const candidates = selection.size ? [...(selected.length < 16 ? related.slice(-(16 - selected.length)) : []), ...selected] : project.nodes.slice(-16);
  const nodes = candidates.map(node => ({
    id: node.id, kind: node.kind, title: node.title.slice(0, 160), text: node.text.slice(0, 2000),
    modelId: node.modelId, aspectRatio: node.aspectRatio, resolution: node.resolution,
    durationSeconds: node.durationSeconds, generateAudio: node.generateAudio, hasMedia: node.assetIds.length > 0,
    active: Boolean(node.job && !['succeeded', 'failed'].includes(node.job.state)),
  }));
  const ids = new Set(nodes.map(node => node.id));
  return { projectId: project.id, updatedAt: project.updatedAt, selectedIds: selectedIds.filter(id => ids.has(id)).slice(0, 16), nodes, edges: project.edges.filter(edge => ids.has(edge.source) && ids.has(edge.target)).slice(0, 80).map(({ source, target }) => ({ source, target })) };
}

export function parseCanvasAgentContext(value: unknown): CanvasAgentContext {
  const row = object(value, ['projectId', 'updatedAt', 'selectedIds', 'nodes', 'edges']);
  const nodes = list(row.nodes, 16).map(item => {
    const node = object(item, ['id', 'kind', 'title', 'text', 'modelId', 'aspectRatio', 'resolution', 'durationSeconds', 'generateAudio', 'hasMedia', 'active']);
    if (!['text', 'script', 'image', 'video', 'audio'].includes(String(node.kind)) || typeof node.generateAudio !== 'boolean' || typeof node.hasMedia !== 'boolean' || typeof node.active !== 'boolean' || !Number.isSafeInteger(node.durationSeconds) || Number(node.durationSeconds) < 0 || Number(node.durationSeconds) > 120) throw new Error('현재 캔버스 설정을 확인해주세요.');
    return { id: ref(node.id), kind: node.kind as CanvasKind, title: text(node.title, 160), text: text(node.text, 2000), modelId: text(node.modelId, 100) as CanvasNode['modelId'], aspectRatio: text(node.aspectRatio, 100), resolution: text(node.resolution, 100), durationSeconds: Number(node.durationSeconds), generateAudio: node.generateAudio, hasMedia: node.hasMedia, active: node.active };
  });
  if (new Set(nodes.map(node => node.id)).size !== nodes.length) throw new Error('중복된 노드가 있습니다.');
  const ids = new Set(nodes.map(node => node.id));
  const selectedIds = list(row.selectedIds, 16).map(ref);
  const edges = list(row.edges, 80).map(item => { const edge = object(item, ['source', 'target']); return { source: ref(edge.source), target: ref(edge.target) }; });
  if (selectedIds.some(id => !ids.has(id)) || edges.some(edge => !ids.has(edge.source) || !ids.has(edge.target))) throw new Error('현재 캔버스 연결을 확인해주세요.');
  return { projectId: ref(row.projectId), updatedAt: text(row.updatedAt, 50, false), selectedIds, nodes, edges };
}

export function parseCanvasAgentPlan(value: unknown, context: Pick<CanvasAgentContext, 'projectId' | 'updatedAt' | 'nodes'>): CanvasAgentPlan {
  const row = object(value, ['summary', 'nodes', 'updates', 'edges', 'generate']);
  const nodes = list(row.nodes, 8).map(item => {
    const node = object(item, ['ref', 'kind', ...SETTINGS]);
    if (!['text', 'script', 'image', 'video'].includes(String(node.kind))) throw new Error('에이전트가 지원하지 않는 노드를 제안했습니다.');
    return { ref: ref(node.ref), kind: node.kind as Exclude<CanvasKind, 'audio'>, ...settings(node) };
  });
  const existing = new Set(context.nodes.map(node => node.id));
  if (new Set(nodes.map(node => node.ref)).size !== nodes.length || nodes.some(node => existing.has(node.ref))) throw new Error('새 노드의 식별자가 중복됐습니다.');
  const known = new Set([...existing, ...nodes.map(node => node.ref)]);
  const updates = list(row.updates, 8).map(item => { const node = object(item, ['ref', ...SETTINGS]); return { ref: ref(node.ref), ...settings(node) }; });
  if (new Set(updates.map(node => node.ref)).size !== updates.length || updates.some(node => !existing.has(node.ref))) throw new Error('수정할 노드를 확인해주세요.');
  const edges = list(row.edges, 16).map(item => { const edge = object(item, ['source', 'target']); return { source: ref(edge.source), target: ref(edge.target) }; });
  const generate = list(row.generate, 4).map(ref);
  if (edges.some(edge => !known.has(edge.source) || !known.has(edge.target)) || generate.some(id => !known.has(id)) || new Set(generate).size !== generate.length) throw new Error('생성하거나 연결할 노드를 확인해주세요.');
  return { projectId: context.projectId, updatedAt: context.updatedAt, summary: text(row.summary, 2000, false), nodes, updates, edges, generate };
}

function updateNode(node: CanvasNode, patch: NodeSettings, models: readonly CanvasModel[]): CanvasNode {
  if (node.job && !['succeeded', 'failed'].includes(node.job.state)) throw new Error('진행 중인 노드는 결과를 확인한 뒤 수정해주세요.');
  const next = { ...node, ...patch } as CanvasNode;
  if (next.kind === 'image' || next.kind === 'video') {
    const model = models.find(model => model.id === next.modelId && model.kind === next.kind);
    if (!model || !model.resolutions.includes(next.resolution) || !model.aspectRatios.includes(next.aspectRatio)) throw new Error('모델과 생성 설정이 현재 지원 범위에 맞지 않습니다.');
    if ((model.id === 'seedream-5-pro' || model.id === 'seedream-5-5') && next.resolution !== '2K') throw new Error('씨드림 이미지는 2K로 준비해주세요.');
    if (next.kind === 'video' && (next.durationSeconds < (model.minDuration ?? 4) || next.durationSeconds > (model.maxDuration ?? 30))) throw new Error('영상 길이가 모델의 지원 범위를 벗어났습니다.');
  } else if (['modelId', 'aspectRatio', 'resolution', 'durationSeconds', 'generateAudio'].some(key => Object.hasOwn(patch, key))) throw new Error('텍스트 노드에는 생성 모델 설정을 적용할 수 없습니다.');
  return next;
}

/** Validate the whole edit before returning it. This never submits a paid generation. */
export function applyCanvasAgentPlan(project: CanvasProject, plan: CanvasAgentPlan, models: readonly CanvasModel[]): AppliedCanvasAgentPlan {
  if (project.id !== plan.projectId || project.updatedAt !== plan.updatedAt) throw new Error('캔버스가 바뀌었습니다. 현재 작업을 기준으로 다시 요청해주세요.');
  if (project.nodes.length + plan.nodes.length > MAX_NODES) throw new Error(`노드는 최대 ${MAX_NODES}개까지 만들 수 있습니다.`);
  const context = buildCanvasAgentContext(project, []);
  // Re-parse tool data at the UI boundary; include every existing node for valid edits.
  const normalized = parseCanvasAgentPlan({ summary: plan.summary, nodes: plan.nodes, updates: plan.updates, edges: plan.edges, generate: plan.generate }, { ...context, nodes: project.nodes.map(node => ({ ...node, hasMedia: node.assetIds.length > 0, active: Boolean(node.job && !['succeeded', 'failed'].includes(node.job.state)) })) });
  const refs = new Map(project.nodes.map(node => [node.id, node.id]));
  const updates = new Map(normalized.updates.map(patch => [patch.ref, patch]));
  let next = { ...project, nodes: project.nodes.map(node => { const patch = updates.get(node.id); if (!patch) return node; const { ref: _ref, ...rest } = patch; void _ref; return updateNode(node, rest, models); }), edges: [...project.edges] };
  const maxX = project.nodes.length ? Math.max(...project.nodes.map(node => node.x)) + NODE_WIDTH + 60 : 80;
  const minY = project.nodes.length ? Math.min(...project.nodes.map(node => node.y)) : 80;
  const addedNodeIds: string[] = [];
  for (let i = 0; i < normalized.nodes.length; i++) {
    const { ref: alias, kind, ...patch } = normalized.nodes[i];
    const node = updateNode(createNode(kind, maxX + (i % 3) * (NODE_WIDTH + 60), minY + Math.floor(i / 3) * (NODE_HEIGHT + 90)), patch, models);
    refs.set(alias, node.id); addedNodeIds.push(node.id); next.nodes.push(node);
  }
  for (const edge of normalized.edges) next = connectNodes(next, refs.get(edge.source)!, refs.get(edge.target)!);
  const generationNodeIds = normalized.generate.map(id => refs.get(id)!);
  if (generationNodeIds.some(id => { const node = next.nodes.find(node => node.id === id); return !node || !['image', 'video'].includes(node.kind) || Boolean(node.job && !['succeeded', 'failed'].includes(node.job.state)); })) throw new Error('생성할 이미지·영상 노드를 확인해주세요.');
  return { project: { ...next, updatedAt: new Date().toISOString() }, addedNodeIds, generationNodeIds };
}
