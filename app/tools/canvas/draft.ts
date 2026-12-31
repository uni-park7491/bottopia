import type { CanvasModel, CanvasModelId } from '../../../lib/canvas/types.ts';
import { MODELS } from '../../../lib/canvas/models.ts';
import { createNode, createProject, fitViewport } from '../../../lib/canvas/graph.ts';

export type StudioDraft = {
  kind: CanvasModel['kind'];
  modelId: CanvasModelId;
  text: string;
  aspectRatio: string;
  resolution: string;
  durationSeconds: number;
  generateAudio: boolean;
};

const KEY = 'bottopia.studio.canvas-import.v1';
const TTL = 20 * 60 * 1000;
export function promptLimit(id: CanvasModelId) { return id === 'nano-banana-2-1' ? 20000 : 5000; }
export function promptMinimum(id: CanvasModelId) { return id === 'seedream-5-5' ? 5 : id === 'seedream-5-pro' ? 4 : 1; }

function validDraft(input: unknown): StudioDraft | null {
  if (!input || typeof input !== 'object') return null;
  const { kind, modelId, text, aspectRatio, resolution, durationSeconds, generateAudio } = input as StudioDraft;
  const model = MODELS.find(m => m.id === modelId && m.kind === kind);
  if (!model || !model.aspectRatios.includes(aspectRatio) || !model.resolutions.includes(resolution)) return null;
  if (typeof text !== 'string' || text.trim().length < promptMinimum(modelId) || text.length > promptLimit(modelId)) return null;
  if (!Number.isInteger(durationSeconds) || durationSeconds < (model.minDuration ?? 5) || durationSeconds > (model.maxDuration ?? 5)) return null;
  return { kind, modelId, text, aspectRatio, resolution, durationSeconds, generateAudio: kind === 'video' && generateAudio === true };
}
export function readDraft(): StudioDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw || raw.length > 125000) return null;
    const { draft, expires } = JSON.parse(raw);
    const now = Date.now();
    if (Number.isSafeInteger(expires) && expires > now && expires <= now + TTL) {
      const valid = validDraft(draft);
      if (valid) return valid;
    }
    sessionStorage.removeItem(KEY);
  } catch { /* No import is offered if tab storage is unavailable. */ }
  return null;
}
export function clearDraft() { try { sessionStorage.removeItem(KEY); } catch { /* Tab storage may be unavailable. */ } }
export function draftProject(draft: StudioDraft, width: number, height: number) {
  const clean = validDraft(draft);
  if (!clean) throw Error('창작실 초안을 다시 확인해 주세요.');
  const next = createProject(clean.kind === 'image' ? '창작실 · 이미지' : '창작실 · 영상');
  const node = { ...createNode(clean.kind, 0, 0), ...clean };
  next.nodes.push(node);
  next.viewport = fitViewport(next, Math.max(280, width), Math.max(180, height - 240));
  return next;
}
