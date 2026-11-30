import test from 'node:test';
import assert from 'node:assert/strict';
import { CanvasProviderError } from '../lib/canvas/kie-provider.ts';
import { submitSume, pollSume } from '../lib/canvas/sume-provider.ts';

const KEY = 'server-only-sume-test-secret';
const JOB = 'job_01234567-89ab-cdef-0123-456789abcdef';
const BASE = 'https://api.sume.com/v1';
const mappings = [
  ['seedream-5-pro', 'seedream-5-pro', '2K'],
  ['seedream-5-5', 'seedream-5.5', '2K'],
  ['nano-banana-2-1', 'nano-banana-2.1', '4K'],
];
const reference = (kind, suffix = 'one', durationSeconds = 5) => ({
  kind, url: `https://owned.example.com/${suffix}.${kind === 'image' ? 'png' : kind === 'video' ? 'mp4' : 'mp3'}`,
  ...(kind === 'image' ? {} : { durationSeconds }),
  ...(kind === 'audio' ? { mime: 'audio/mpeg' } : {}),
});
const input = (modelId = 'seedream-5-pro', resolution = '2K', references = []) => ({
  operationId: 'operation-stable-one', modelId, prompt: 'A ceramic cup in soft studio light.',
  aspectRatio: '16:9', resolution, durationSeconds: 15, generateAudio: true, references,
});
const job = (model = 'seedream-5-pro', status = 'queued', extra = {}) => ({
  id: JOB, model, type: model === 'seedance-2.5' ? 'video_generation' : 'image_generation', status, ...extra,
});
const accepted = (model = 'seedream-5-pro', extra = {}) => ({ data: {
  request_id: JOB, job: job(model), next_poll_after_seconds: 4, ...extra,
} });
const statusBody = (state, model = 'seedream-5-pro', extra = {}) => ({ data: {
  request_id: JOB, job_id: JOB, status: ({ queued: 'IN_QUEUE', processing: 'IN_PROGRESS', completed: 'COMPLETED', failed: 'FAILED', canceled: 'CANCELED' })[state],
  sume_status: state, result_ready: state === 'completed', terminal: ['completed', 'failed', 'canceled'].includes(state),
  next_poll_after_seconds: 4, job: job(model, state), ...extra,
} });
const artifact = (kind = 'image', url = `https://media.sume.com/opaque/output.${kind === 'video' ? 'mp4' : 'png'}?signature=valid`) => ({
  id: 'artifact_opaque', type: kind, url, content_type: kind === 'video' ? 'video/mp4' : 'image/png',
});
const resultBody = (model = 'seedream-5-pro', artifacts = [artifact()], extraJob = {}) => ({ data: {
  request_id: JOB, job_id: JOB, status: 'COMPLETED', result: { artifacts }, job: job(model, 'completed', extraJob),
} });
function sequence(...responses) {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, options, body: options?.body ? JSON.parse(options.body) : undefined });
    assert.ok(responses.length, 'Unexpected extra upstream request');
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return next instanceof Response ? next : Response.json(next);
  };
  return { calls, fetcher };
}
async function rejectsSafely(promise, code) {
  await assert.rejects(promise, error => error instanceof CanvasProviderError
    && (!code || error.code === code)
    && !error.message.includes(KEY)
    && !error.message.includes('upstream-private-detail'));
}

test('Sume image models send exact model IDs, requested K resolution and a single output', async () => {
  for (const [internal, external, resolution] of mappings) {
    for (const refs of [[], [reference('image')]]) {
      for (const httpStatus of [200, 202]) {
        const { calls, fetcher } = sequence(Response.json(accepted(external), { status: httpStatus }));
        const receipt = await submitSume(input(internal, resolution, refs), KEY, fetcher);
        assert.equal(receipt.taskId, JOB);
        assert.ok(receipt.pollAfterSeconds > 0);
        assert.equal(calls.length, 1);
        assert.equal(calls[0].url, `${BASE}/image-router/generate`);
        assert.deepEqual(calls[0].body, {
          model: external, prompt: input().prompt, resolution, aspect_ratio: '16:9', num_images: 1,
          output_format: 'png', mode: 'async', media: { delivery: 'url' },
          ...(refs.length ? { image_urls: refs.map(ref => ref.url) } : {}),
        });
        assert.equal(calls[0].options.method, 'POST');
        assert.equal(calls[0].options.headers.Authorization, `Bearer ${KEY}`);
        assert.equal(calls[0].options.headers['Idempotency-Key'], 'canvas-operation-stable-one');
        assert.equal(calls[0].options.headers['x-api-key'], undefined);
        assert.equal(calls[0].options.redirect, 'error');
        assert.equal(calls[0].options.cache, 'no-store');
        assert.ok(calls[0].options.signal instanceof AbortSignal);
      }
    }
  }
});

test('Sume Seedance preserves 15 and 30 seconds, native audio and multimodal reference roles', async () => {
  const refs = [reference('image'), reference('video'), reference('audio')];
  for (const durationSeconds of [15, 30]) {
    for (const generateAudio of [false, true]) {
      const { calls, fetcher } = sequence(accepted('seedance-2.5'));
      await submitSume({ ...input('seedance-2-5', '1080p', refs), durationSeconds, generateAudio }, KEY, fetcher);
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, `${BASE}/video-router/generate`);
      assert.deepEqual(calls[0].body, {
        model: 'seedance-2.5', prompt: input().prompt, duration: durationSeconds, resolution: '1080p',
        aspect_ratio: '16:9', generate_audio: generateAudio, mode: 'async', media: { delivery: 'url' },
        reference_image_urls: [refs[0].url], reference_video_urls: [refs[1].url], reference_audio_urls: [refs[2].url],
      });
    }
  }
  const { calls, fetcher } = sequence(accepted('seedance-2.5'));
  await submitSume(input('seedance-2-5', '720p'), KEY, fetcher);
  for (const field of ['reference_image_urls', 'reference_video_urls', 'reference_audio_urls', 'image_url', 'video_url']) {
    assert.equal(calls[0].body[field], undefined, `${field} must not become a fake or empty reference`);
  }
});

test('invalid Sume models, settings, audio-only references and unsafe input URLs cannot create a job', async () => {
  const { calls, fetcher } = sequence(accepted());
  for (const value of [
    input('seedream-5-lite'), input('seedream-5-pro', '4K'), input('seedream-5-5', '4K'),
    { ...input(), prompt: ' ' }, { ...input(), operationId: '' }, { ...input(), operationId: 'bad\nheader' },
    { ...input(), aspectRatio: 'unsupported' },
    input('seedream-5-pro', '2K', [reference('video')]),
    input('seedream-5-pro', '2K', Array.from({ length: 11 }, (_, i) => reference('image', String(i)))),
    input('seedance-2-5', '720p', [reference('audio')]),
    input('seedance-2-5', '720p', [reference('image'), { ...reference('audio'), mime: 'audio/ogg' }]),
    { ...input('seedance-2-5', '720p'), durationSeconds: 31 },
    input('seedance-2-5', '720p', [reference('image'), reference('video', 'long', 31)]),
    input('seedance-2-5', '720p', Array.from({ length: 31 }, (_, i) => reference('image', String(i)))),
    input('seedream-5-pro', '2K', [{ kind: 'image', url: 'http://owned.example.com/x.png' }]),
    input('seedream-5-pro', '2K', [{ kind: 'image', url: 'https://127.0.0.1/x.png' }]),
    input('seedream-5-pro', '2K', [{ kind: 'image', url: 'https://user:password@owned.example.com/x.png' }]),
  ]) await rejectsSafely(submitSume(value, KEY, fetcher), 'invalid_input');
  assert.equal(calls.length, 0);
});

test('accepted Sume response must identify the requested job, model and media kind', async () => {
  for (const response of [
    accepted('seedream-5-pro', { request_id: 'job_other' }),
    accepted('seedream-5-pro', { job: job('seedream-5.5') }),
    accepted('seedream-5-pro', { job: job('seedream-5-pro', 'queued', { type: 'video_generation' }) }),
    accepted('seedream-5-pro', { request_id: '../private', job: job('seedream-5-pro', 'queued', { id: '../private' }) }),
    {}, { data: {} },
  ]) {
    const { calls, fetcher } = sequence(response);
    await rejectsSafely(submitSume(input(), KEY, fetcher), 'invalid_response');
    assert.equal(calls.length, 1);
  }
});

test('Sume ambiguous network failures and HTTP errors are sanitized and never retry a paid POST', async () => {
  for (const status of [400, 401, 402, 409, 429, 500, 503]) {
    const { calls, fetcher } = sequence(Response.json({ error: { code: 'internal', message: `${KEY} upstream-private-detail` } }, { status }));
    await rejectsSafely(submitSume(input(), KEY, fetcher));
    assert.equal(calls.length, 1);
  }
  for (const error of [new Error(`${KEY} upstream-private-detail`), new DOMException('upstream-private-detail', 'AbortError')]) {
    const { calls, fetcher } = sequence(error);
    await rejectsSafely(submitSume(input(), KEY, fetcher));
    assert.equal(calls.length, 1);
  }
  const { calls, fetcher } = sequence(new Response('upstream-private-detail', { status: 202 }));
  await rejectsSafely(submitSume(input(), KEY, fetcher), 'invalid_response');
  assert.equal(calls.length, 1);
});

test('Sume timeout aborts one submitted request without an implicit second job', async () => {
  const original = globalThis.setTimeout;
  let calls = 0;
  globalThis.setTimeout = (callback, milliseconds, ...args) => original(callback, milliseconds >= 1000 ? 1 : milliseconds, ...args);
  try {
    const fetcher = async (_url, options) => {
      calls++;
      return new Promise((_, reject) => options.signal.addEventListener('abort', () => reject(new DOMException('upstream-private-detail', 'AbortError')), { once: true }));
    };
    await rejectsSafely(submitSume(input(), KEY, fetcher));
    assert.equal(calls, 1);
  } finally { globalThis.setTimeout = original; }
});

test('Sume polls fixed authenticated paths and maps queued, processing and terminal failures', async () => {
  for (const [state, expected] of [['queued', 'queued'], ['processing', 'running'], ['failed', 'failed'], ['canceled', 'failed']]) {
    for (const onlyUppercase of [false, true]) {
      const response = statusBody(state);
      if (onlyUppercase) delete response.data.sume_status;
      response.data.status_url = 'http://127.0.0.1/internal';
      response.data.result_url = 'https://attacker.example.com/steal';
      response.data.job.error = { message: `${KEY} upstream-private-detail` };
      const { calls, fetcher } = sequence(response);
      const value = await pollSume(JOB, KEY, 'seedream-5-pro', fetcher);
      assert.equal(value.state, expected);
      assert.deepEqual(value.outputs, []);
      assert.equal(JSON.stringify(value).includes(KEY), false);
      assert.equal(JSON.stringify(value).includes('upstream-private-detail'), false);
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, `${BASE}/jobs/${JOB}/status`);
      assert.equal(calls[0].options.method, 'GET');
      assert.equal(calls[0].options.headers.Authorization, `Bearer ${KEY}`);
      assert.equal(calls[0].options.redirect, 'error');
    }
  }
});

test('Sume completion reads a separate result and preserves signed Sume media URLs', async () => {
  for (const [internal, external, kind] of [['seedream-5-pro', 'seedream-5-pro', 'image'], ['seedance-2-5', 'seedance-2.5', 'video']]) {
    const output = artifact(kind);
    const response = statusBody('completed', external);
    response.data.result_url = 'https://attacker.example.com/steal';
    const { calls, fetcher } = sequence(response, resultBody(external, [output]));
    const value = await pollSume(JOB, KEY, internal, fetcher);
    assert.equal(value.state, 'succeeded');
    assert.equal(value.outputs.length, 1);
    assert.equal(value.outputs[0].url, output.url);
    assert.equal(value.outputs[0].kind, kind);
    assert.deepEqual(calls.map(call => call.url), [`${BASE}/jobs/${JOB}/status`, `${BASE}/jobs/${JOB}/result`]);
    assert.ok(calls.every(call => call.options.method === 'GET' && call.options.headers.Authorization === `Bearer ${KEY}`));
  }
});

test('Sume rejects malformed identity, unsupported state and unsafe completed outputs', async () => {
  for (const response of [
    statusBody('queued', 'seedream-5.5'),
    statusBody('queued', 'seedream-5-pro', { job_id: 'job_wrong' }),
    statusBody('queued', 'seedream-5-pro', { status: 'COMPLETED' }),
    statusBody('queued', 'seedream-5-pro', { sume_status: 'mystery', status: 'MYSTERY' }),
  ]) await rejectsSafely(pollSume(JOB, KEY, 'seedream-5-pro', sequence(response).fetcher), 'invalid_response');
  for (const url of [
    'http://media.sume.com/out.png', 'https://media.sume.com.attacker.example/out.png',
    'https://attacker.example/out.png', 'https://127.0.0.1/out.png',
    'https://user:password@media.sume.com/out.png', 'https://media.sume.com:8443/out.png',
    `https://media.sume.com/${KEY}/out.png`,
    `https://media.sume.com/out.png?leak=${Array.from(KEY).map(char => '%' + char.charCodeAt(0).toString(16)).join('')}`,
  ]) {
    const { fetcher } = sequence(statusBody('completed'), resultBody('seedream-5-pro', [artifact('image', url)]));
    await rejectsSafely(pollSume(JOB, KEY, 'seedream-5-pro', fetcher), 'invalid_response');
  }
  for (const artifacts of [[], [artifact('video')]]) {
    const { fetcher } = sequence(statusBody('completed'), resultBody('seedream-5-pro', artifacts));
    await rejectsSafely(pollSume(JOB, KEY, 'seedream-5-pro', fetcher), 'invalid_response');
  }
});

test('Sume result readiness races use read polling without creating another task', async () => {
  for (const [code, expected] of [['job_not_completed', 'running'], ['job_failed', 'failed'], ['job_canceled', 'failed']]) {
    const { calls, fetcher } = sequence(statusBody('completed'), Response.json({ error: { code, message: 'upstream-private-detail' } }, { status: 409 }));
    const value = await pollSume(JOB, KEY, 'seedream-5-pro', fetcher);
    assert.equal(value.state, expected);
    assert.deepEqual(value.outputs, []);
    assert.equal(JSON.stringify(value).includes('upstream-private-detail'), false);
    assert.equal(calls.length, 2);
    assert.ok(calls.every(call => call.options.method === 'GET'));
  }
});

test('Sume result identity must match the status job rather than accepting another model output', async () => {
  for (const wrongJob of [job('seedream-5.5', 'completed'), job('seedream-5-pro', 'completed', { id: 'job_other' }), job('seedream-5-pro', 'completed', { type: 'video_generation' })]) {
    const result = resultBody();
    result.data.job = wrongJob;
    const { fetcher } = sequence(statusBody('completed'), result);
    await rejectsSafely(pollSume(JOB, KEY, 'seedream-5-pro', fetcher), 'invalid_response');
  }
});

test('Sume credit-only usage is not reinterpreted as a settled USD charge', async () => {
  const { fetcher } = sequence(statusBody('completed'), resultBody('seedream-5-pro', [artifact()], {
    usage_summary: { status: 'captured', final: true, reserved_credits: 123, captured_credits: 123 },
  }));
  const value = await pollSume(JOB, KEY, 'seedream-5-pro', fetcher);
  assert.equal(value.state, 'succeeded');
  assert.equal(value.actualCost, undefined);
});

test('Sume reports only final explicit USD fields and rejects oversized upstream JSON without retry', async () => {
  for (const [usage, expected] of [[{ final: false, cost: 1.25 }, undefined], [{ final: true, cost: 0 }, { amount: 0, currency: 'USD' }], [{ final: true, captured_usd_cents: 42 }, { amount: 0.42, currency: 'USD' }]]) {
    const { fetcher } = sequence(statusBody('completed'), resultBody('seedream-5-pro', [artifact()], { usage_summary: usage }));
    assert.deepEqual((await pollSume(JOB, KEY, 'seedream-5-pro', fetcher)).actualCost, expected);
  }
  const { calls, fetcher } = sequence(Response.json({ data: { padding: 'x'.repeat(262145) } }));
  await rejectsSafely(submitSume(input(), KEY, fetcher), 'invalid_response');
  assert.equal(calls.length, 1);
});

test('missing server keys, browser use and malformed poll IDs are rejected before fetch', async () => {
  const { fetcher, calls } = sequence(accepted());
  for (const key of ['', '\nsecret']) await rejectsSafely(submitSume(input(), key, fetcher));
  for (const id of ['', '../private', 'job?token=leak', 'x'.repeat(181)]) {
    await rejectsSafely(pollSume(id, KEY, 'seedream-5-pro', fetcher), 'invalid_input');
  }
  globalThis.window = {};
  try { await rejectsSafely(submitSume(input(), KEY, fetcher)); }
  finally { delete globalThis.window; }
  assert.equal(calls.length, 0);
});
