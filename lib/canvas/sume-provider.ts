import { isIP } from 'node:net';
import { CanvasProviderError } from './kie-provider.ts';
import { getCanvasModel } from './models.ts';
import type { JobState, ProviderInput, ProviderJob, ProviderResult } from './types.ts';

// Server routes inject the ordinary Sume API key. Never follow upstream polling URLs.
const ORIGIN = 'https://api.sume.com';
const TASK_ID = /^[A-Za-z0-9_-]{1,180}$/;
const MODELS: Record<string, string> = {
  'seedream-5-pro': 'seedream-5-pro', 'seedream-5-5': 'seedream-5.5',
  'nano-banana-2-1': 'nano-banana-2.1', 'seedance-2-5': 'seedance-2.5',
};
const STATES: Record<string, JobState> = { queued: 'queued', processing: 'running', completed: 'succeeded', failed: 'failed', canceled: 'failed' };
const PUBLIC_STATES: Record<string, string> = { IN_QUEUE: 'queued', IN_PROGRESS: 'processing', COMPLETED: 'completed', FAILED: 'failed', CANCELED: 'canceled' };
type ObjectValue = Record<string, unknown>;
const object = (value: unknown): ObjectValue | null => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as ObjectValue : null;
const invalidInput = (): never => { throw new CanvasProviderError('invalid_input', 400, 'Sume 모델 설정과 참조 파일을 확인해주세요.'); };
const invalidResponse = (): never => { throw new CanvasProviderError('invalid_response', 502, 'Sume 작업 응답을 확인하지 못했습니다. 중복 제출 전에 작업 내역을 확인해주세요.'); };

function assertKey(key: string) {
  if (typeof window !== 'undefined') throw new CanvasProviderError('server_only', 403, 'Sume API는 서버에서만 호출할 수 있습니다.');
  if (typeof key !== 'string' || !key.trim() || /[\r\n]/.test(key)) throw new CanvasProviderError('config_missing', 503, 'Sume API 연결이 필요합니다.');
}
function safeUrl(value: unknown, key: string, output = false): string {
  if (typeof value !== 'string' || value.length > 12000) return invalidInput();
  let decoded = value;
  for (let index = 0; index < 3 && key.length >= 8; index++) {
    if (decoded.includes(key)) return invalidInput();
    try { decoded = decodeURIComponent(decoded); } catch { break; }
  }
  try {
    const u = new URL(value), host = u.hostname.toLowerCase();
    if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443') || isIP(host.replace(/^\[|\]$/g, '')) || !host.includes('.') || /(^|\.)(localhost|local|internal|test|invalid)$/.test(host) || host.endsWith('.') || (output && host !== 'media.sume.com')) return invalidInput();
    return u.href;
  } catch { return invalidInput(); }
}
function pollSeconds(data: ObjectValue): number {
  const values = [data.next_poll_after_seconds, data.recommended_poll_interval_seconds, data.retry_after_seconds].filter((value): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 3600);
  return values.length ? Math.ceil(Math.max(2, ...values)) : 8;
}
async function readJson(response: Response): Promise<ObjectValue> {
  const reader = response.body?.getReader();
  if (!reader) return invalidResponse();
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 262144) { await reader.cancel(); return invalidResponse(); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    return object(JSON.parse(new TextDecoder().decode(bytes))) ?? invalidResponse();
  } catch { return invalidResponse(); }
  finally { reader.releaseLock(); }
}
async function call(path: string, key: string, fetcher: typeof fetch, body?: ObjectValue, operationId?: string): Promise<ObjectValue> {
  assertKey(key);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetcher(ORIGIN + path, {
      method: body ? 'POST' : 'GET', cache: 'no-store', redirect: 'error', signal: controller.signal,
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json', 'Idempotency-Key': `canvas-${operationId}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const envelope = await readJson(response);
    if (!response.ok) {
      const code = object(envelope.error)?.code;
      if (response.status === 409 && ['job_not_completed', 'job_failed', 'job_canceled'].includes(String(code))) throw new CanvasProviderError(String(code), 409, 'Sume 작업 상태가 변경되었습니다.');
      // An idempotency conflict names an existing intent; do not silently submit a new one.
      if (response.status === 409 && code === 'idempotency_conflict') throw new CanvasProviderError('provider_idempotency_conflict', 502, '기존 Sume 작업과 요청 내용이 다릅니다. 새로 제출하지 말고 작업 내역을 확인해주세요.');
      throw new CanvasProviderError('provider_rejected', response.status >= 400 && response.status < 500 ? response.status : 502, 'Sume가 요청을 처리하지 못했습니다. 연결·잔액·입력 조건과 작업 내역을 확인해주세요.');
    }
    return object(envelope.data) ?? invalidResponse();
  } catch (error) {
    if (controller.signal.aborted || (error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name))) throw new CanvasProviderError('provider_timeout', 504, 'Sume 접수 결과를 확인하지 못했습니다. 자동 재시도하지 않으며 작업 내역 확인이 필요합니다.');
    if (error instanceof CanvasProviderError) throw error;
    throw new CanvasProviderError('provider_network', 502, 'Sume 연결 결과를 확인하지 못했습니다. 중복 생성 전에 작업 내역을 확인해주세요.');
  } finally { clearTimeout(timer); }
}
function validateJob(data: ObjectValue, taskId: string, modelId: string, phase: 'submit' | 'status' | 'result') {
  if (data.request_id !== taskId || (phase !== 'submit' && data.job_id !== taskId)) return invalidResponse();
  const job = object(data.job);
  if (phase !== 'status' && !job) return invalidResponse();
  if (job && (job.id !== taskId || job.model !== MODELS[modelId] || job.type !== (modelId === 'seedance-2-5' ? 'video_generation' : 'image_generation') || typeof job.status !== 'string' || !Object.hasOwn(STATES, job.status) || (phase === 'result' && job.status !== 'completed'))) return invalidResponse();
}

export async function submitSume(input: ProviderInput, key: string, fetcher: typeof fetch = fetch): Promise<ProviderJob> {
  assertKey(key);
  const model = getCanvasModel(input?.modelId, 'sume');
  if (!model || typeof input.operationId !== 'string' || !/^[A-Za-z0-9_-]{1,180}$/.test(input.operationId) || typeof input.prompt !== 'string' || !input.prompt.trim() || !model.resolutions.includes(input.resolution) || !model.aspectRatios.includes(input.aspectRatio) || !Array.isArray(input.references)) return invalidInput();
  const prompt = input.prompt.trim(), min = input.modelId === 'seedream-5-5' ? 5 : input.modelId === 'seedream-5-pro' ? 4 : 1;
  if (prompt.length < min || prompt.length > (input.modelId === 'nano-banana-2-1' ? 20000 : 5000)) return invalidInput();
  const counts = { image: 0, video: 0, audio: 0 }, seconds = { video: 0, audio: 0 };
  for (const ref of input.references) {
    if (!ref || !Object.hasOwn(counts, ref.kind)) return invalidInput();
    counts[ref.kind]++;
    if (ref.kind !== 'image') {
      if (typeof ref.durationSeconds !== 'number' || !Number.isFinite(ref.durationSeconds) || ref.durationSeconds < 2 || ref.durationSeconds > 30) return invalidInput();
      seconds[ref.kind] += ref.durationSeconds;
    }
    if (ref.kind === 'audio' && !['audio/mpeg', 'audio/wav', 'audio/x-wav'].includes(ref.mime ?? '')) return invalidInput();
    safeUrl(ref.url, key);
  }
  if (input.references.length > 50 || counts.image > model.maxImages || counts.video > model.maxVideos || counts.audio > model.maxAudios || seconds.video > 30 || seconds.audio > 30 || (counts.audio > 0 && counts.image + counts.video === 0)) return invalidInput();
  const urls = (kind: string) => input.references.filter(ref => ref.kind === kind).map(ref => ref.url);
  let body: ObjectValue;
  if (model.kind === 'image') {
    body = { model: MODELS[input.modelId], prompt, resolution: input.resolution, aspect_ratio: input.aspectRatio, num_images: 1, output_format: 'png', mode: 'async', media: { delivery: 'url' }, ...(counts.image ? { image_urls: urls('image') } : {}) };
  } else {
    if (!Number.isInteger(input.durationSeconds) || input.durationSeconds < 4 || input.durationSeconds > 30 || typeof input.generateAudio !== 'boolean') return invalidInput();
    body = { model: MODELS[input.modelId], prompt, resolution: input.resolution, aspect_ratio: input.aspectRatio, duration: input.durationSeconds, generate_audio: input.generateAudio, mode: 'async', media: { delivery: 'url' }, ...(counts.image ? { reference_image_urls: urls('image') } : {}), ...(counts.video ? { reference_video_urls: urls('video') } : {}), ...(counts.audio ? { reference_audio_urls: urls('audio') } : {}) };
  }
  const data = await call(model.kind === 'image' ? '/v1/image-router/generate' : '/v1/video-router/generate', key, fetcher, body, input.operationId);
  const taskId = data.request_id;
  if (typeof taskId !== 'string' || !TASK_ID.test(taskId) || (key.length >= 8 && taskId.includes(key))) return invalidResponse();
  validateJob(data, taskId, input.modelId, 'submit');
  return { taskId, pollAfterSeconds: pollSeconds(data) };
}

export async function pollSume(taskId: string, key: string, modelId: string, fetcher: typeof fetch = fetch): Promise<ProviderResult> {
  assertKey(key);
  const model = getCanvasModel(modelId, 'sume');
  if (typeof taskId !== 'string' || !TASK_ID.test(taskId) || !model) return invalidInput();
  const path = `/v1/jobs/${encodeURIComponent(taskId)}`;
  const status = await call(path + '/status', key, fetcher);
  validateJob(status, taskId, modelId, 'status');
  const raw = typeof status.sume_status === 'string' ? status.sume_status : PUBLIC_STATES[String(status.status)];
  if (!raw || !Object.hasOwn(STATES, raw) || (status.status !== undefined && PUBLIC_STATES[String(status.status)] !== raw)) return invalidResponse();
  const state = STATES[raw];
  if (state === 'failed') return { state, outputs: [], message: raw === 'canceled' ? 'Sume 작업이 취소되었습니다.' : 'Sume 생성에 실패했습니다. 입력 조건과 작업 내역을 확인해주세요.' };
  if (state !== 'succeeded' || status.result_ready !== true) return { state: state === 'queued' ? 'queued' : 'running', outputs: [], pollAfterSeconds: pollSeconds(status) };
  let data: ObjectValue;
  try { data = await call(path + '/result', key, fetcher); }
  catch (error) {
    if (error instanceof CanvasProviderError && error.code === 'job_not_completed') return { state: 'running', outputs: [], pollAfterSeconds: pollSeconds(status) };
    if (error instanceof CanvasProviderError && ['job_failed', 'job_canceled'].includes(error.code)) return { state: 'failed', outputs: [], message: 'Sume 작업이 완료되지 않았습니다. 작업 내역을 확인해주세요.' };
    throw error;
  }
  validateJob(data, taskId, modelId, 'result');
  if (data.status !== 'COMPLETED') return invalidResponse();
  const artifacts = object(data.result)?.artifacts;
  if (!Array.isArray(artifacts) || artifacts.length !== 1) return invalidResponse();
  const outputs = artifacts.map(value => {
    const artifact = object(value);
    if (!artifact || artifact.type !== model.kind) return invalidResponse();
    let url: string;
    try { url = safeUrl(artifact.url, key, true); } catch { return invalidResponse(); }
    const mime = artifact.content_type;
    if (mime !== null && mime !== undefined && !(model.kind === 'image' ? ['image/png', 'image/jpeg', 'image/webp'] : ['video/mp4']).includes(String(mime))) return invalidResponse();
    return { url, kind: model.kind, ...(typeof mime === 'string' ? { mime } : {}) };
  });
  const usage = object(object(data.job)?.usage_summary);
  const amount = usage?.final === true ? (typeof usage.cost === 'number' ? usage.cost : typeof usage.captured_usd_cents === 'number' ? usage.captured_usd_cents / 100 : undefined) : undefined;
  return { state: 'succeeded', outputs, ...(typeof amount === 'number' && Number.isFinite(amount) && amount >= 0 && amount <= 1e6 ? { actualCost: { amount, currency: 'USD' } } : {}) };
}
