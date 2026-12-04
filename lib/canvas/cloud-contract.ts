import { parseProject } from './graph.ts';
import { getCanvasModel } from './models.ts';
import type { CanvasNode, CanvasProject } from './types.ts';

export const CLOUD_PROJECT_BYTES = 4 * 1024 * 1024;
export const isCloudId = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export type CloudProject = { project: CanvasProject; revision: string; updatedAt: string };
export type CloudProjectSummary = { id: string; title: string; revision: string; updatedAt: string };

/** Portable graph only. Local media, job receipts and viewport are never uploaded. */
export function toCloudProject(value: unknown): CanvasProject {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('캔버스 데이터 형식을 확인해주세요.');
  const source = value as Record<string, unknown>;
  if (!isCloudId(source.id) || !Array.isArray(source.nodes)) throw new Error('캔버스 ID 또는 노드를 확인해주세요.');
  const nodes = source.nodes.map(value => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('노드 형식을 확인해주세요.');
    const node = value as Record<string, unknown>;
    return Object.fromEntries(['id', 'kind', 'x', 'y', 'title', 'text', 'modelId', 'aspectRatio', 'resolution', 'durationSeconds', 'generateAudio', 'count', 'groupId'].filter(key => node[key] !== undefined).map(key => [key, node[key]]).concat([['assetIds', []]]));
  });
  return parseProject(JSON.stringify({ format: source.format, id: source.id, title: source.title, nodes,
    edges: source.edges, groups: source.groups, viewport: { x: 40, y: 40, zoom: 1 }, updatedAt: source.updatedAt }));
}

const patchFields = new Set(['title', 'text', 'x', 'y', 'modelId', 'aspectRatio', 'resolution', 'durationSeconds', 'generateAudio', 'count']);
export function patchCloudNode(project: CanvasProject, nodeId: string, patch: unknown): CanvasProject {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('노드 수정 형식을 확인해주세요.');
  const fields = Object.keys(patch);
  if (!fields.length || fields.some(key => !patchFields.has(key))) throw new Error('수정할 수 없는 노드 항목입니다.');
  if (!project.nodes.some(node => node.id === nodeId)) throw new Error('노드를 찾을 수 없습니다.');
  const result = toCloudProject({ ...project, nodes: project.nodes.map(node => node.id === nodeId ? { ...node, ...patch } : node) });
  const node = result.nodes.find(node => node.id === nodeId)!;
  validateModelSettings(node);
  return result;
}

function validateModelSettings(node: CanvasNode): void {
  if (node.kind !== 'image' && node.kind !== 'video') return;
  const model = getCanvasModel(node.modelId, 'sume');
  if (!model || model.kind !== node.kind) throw new Error('노드 종류와 모델이 맞지 않습니다.');
  if (!model.resolutions.includes(node.resolution)) throw new Error('모델 해상도를 확인해주세요.');
  if (!model.aspectRatios.includes(node.aspectRatio)) throw new Error('모델 화면 비율을 확인해주세요.');
  if (node.kind === 'video' && (!Number.isInteger(node.durationSeconds) || node.durationSeconds < model.minDuration! || node.durationSeconds > model.maxDuration!)) throw new Error('영상 길이는 4~30초입니다.');
}
