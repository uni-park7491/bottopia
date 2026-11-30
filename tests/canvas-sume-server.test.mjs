import test from 'node:test';
import assert from 'node:assert/strict';
import { billingFixture } from './canvas-server-billing-fixture.mjs';
import { createCanvasHandlers, signJobReceipt, verifyJobReceipt } from '../lib/canvas/server.ts';

const OWNER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTHER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const NOW = 1796000000000;
const env = { CANVAS_IMAGE_PROVIDER: 'sume', CANVAS_VIDEO_PROVIDER: 'sume', SUME_API_KEY: 'fake-sume-only-unit-key', KIE_API_KEY: 'fake-kie-only-unit-key', BEATAPI_API_KEY: 'fake-beat-only-unit-key', OPENSAND_API_KEY: 'fake-open-only-unit-key', CANVAS_JOB_SECRET: 'fake-only-unit-job-signing-secret-over32characters', CANVAS_GENERATION_ENABLED: 'true', CANVAS_CREDIT_PRICING_ENABLED: 'true' };
const input = (modelId = 'seedance-2-5') => ({ operationId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', modelId, prompt: 'A cinematic landscape with soft ambient light.', aspectRatio: '16:9', resolution: modelId === 'seedance-2-5' ? '720p' : modelId === 'nano-banana-2-1' ? '4K' : '2K', durationSeconds: 15, generateAudio: true, references: [] });
const request = body => new Request('https://studio.example.com/api/canvas/generate', { method: 'POST', headers: { Origin: 'https://studio.example.com', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const statusRequest = receipt => new Request('https://studio.example.com/api/canvas/status?receipt=' + encodeURIComponent(receipt));

function harness(options = {}) {
  const configuration = { ...env, ...options.env };
  const calls = [];
  const tasks = new Map();
  const accounting = billingFixture(options.accounting);
  const api = createCanvasHandlers({
    env: configuration, now: () => NOW, owner: async () => options.owner === undefined ? { id: OWNER } : options.owner, currentUser: async () => options.user === undefined ? (options.owner === undefined ? { id: OWNER } : options.owner) : options.user, billing: options.billing === null ? undefined : options.billing ?? accounting.billing,
    guard: async () => null, wallet: async () => ({ availableCredits: 1000 }),
    storage: () => ({
      info: async key => ({ data: { contentType: key.endsWith('.m4a') ? 'audio/mp4' : 'image/png', size: 1000 }, error: null }),
      createSignedUrl: async key => ({ data: { signedUrl: `https://owned.example.com/${key.split('/').at(-1)}?token=reference` }, error: null }),
      createSignedUploadUrl: async () => ({ data: null, error: true }), remove: async () => ({ error: null }),
    }),
    fetcher: async (url, init) => {
      calls.push({ url, init });
      if (options.providerResponse) return options.providerResponse(url, init);
      if (url.startsWith('https://api.kie.ai/')) return Response.json({ code: 200, data: { state: 'success', resultJson: JSON.stringify({ resultUrls: ['https://old.example.com/output.png'] }) } });
      if (url.startsWith('https://api.beatapi.io/')) return Response.json({ data: { status: 'succeeded', output: { media: [{ type: 'video', url: 'https://old.example.com/output.mp4', mime_type: 'video/mp4' }] } } });
      assert.ok(url.startsWith('https://api.sume.com/'));
      assert.equal(init.headers.Authorization, `Bearer ${configuration.SUME_API_KEY}`);
      if (init.method === 'POST') {
        const body = JSON.parse(init.body), id = `job_${calls.length}`;
        const kind = body.model === 'seedance-2.5' ? 'video' : 'image';
        const job = { id, type: `${kind}_generation`, model: body.model, status: 'queued' }; tasks.set(id, job);
        return Response.json({ data: { request_id: id, job, next_poll_after_seconds: 8 } }, { status: 202 });
      }
      const id = url.split('/').at(-2), job = tasks.get(id) ?? { id, type: 'video_generation', model: 'seedance-2.5', status: 'completed' };
      if (url.endsWith('/status')) return Response.json({ data: { request_id: id, job_id: id, job: { ...job, status: 'completed' }, sume_status: 'completed', status: 'COMPLETED', result_ready: true } });
      const kind = job.type === 'image_generation' ? 'image' : 'video';
      return Response.json({ data: { request_id: id, job_id: id, job: { ...job, status: 'completed' }, status: 'COMPLETED', result: { artifacts: [{ id: 'opaque-artifact', type: kind, url: `https://media.sume.com/opaque.${kind === 'image' ? 'png' : 'mp4'}?signature=temporary`, content_type: kind === 'image' ? 'image/png' : 'video/mp4' }] } } });
    },
  });
  return { api, calls, configuration, accounting };
}

test('Sume is explicit, credentials stay server-side, and paid generation remains off by default', async () => {
  const h = harness({ env: { CANVAS_GENERATION_ENABLED: undefined } });
  const models = await (await h.api.models(new Request('https://studio.example.com/api/canvas/models'))).json();
  assert.equal(models.models.length, 4);
  assert.ok(models.models.every(model => model.providerId === 'sume' && model.connected && !model.canGenerate));
  assert.ok(!JSON.stringify(models).includes(env.SUME_API_KEY));
  assert.equal((await h.api.generate(request(input()))).status, 503); assert.equal(h.calls.length, 0);
  const missing = harness({ env: { SUME_API_KEY: undefined } });
  assert.equal((await missing.api.generate(request(input()))).status, 503); assert.equal(missing.calls.length, 0);
  for (const bad of [{ CANVAS_IMAGE_PROVIDER: '' }, { CANVAS_IMAGE_PROVIDER: 'unknown' }, { CANVAS_VIDEO_PROVIDER: '' }]) {
    const invalid = harness({ env: bad }); assert.equal((await invalid.api.generate(request(input()))).status, 503); assert.equal(invalid.calls.length, 0);
  }
});

test('explicit Sume request rejection releases credits, while ambiguous failures retain them', async () => {
  for (const status of [400, 402, 422, 429, 409, 500]) {
    const h = harness({ providerResponse: () => Response.json({ error: { code: 'request_rejected' } }, { status }) });
    const response = await h.api.generate(request(input()));
    assert.equal(response.status, status >= 500 || status === 409 ? 502 : status);
    const safeRejection = [400, 402, 422, 429].includes(status);
    assert.deepEqual(h.accounting.calls.settle.map(call => call.state), safeRejection ? ['failed'] : []);
    assert.equal(h.accounting.calls.unknown.length, safeRejection ? 0 : 1);
    assert.equal(h.calls.length, 1);
  }
});

test('Sume validation before any POST releases only the newly reserved intent', async () => {
  const h = harness(); const invalid = { ...input('seedream-5-5'), prompt: 'x' };
  assert.equal((await h.api.generate(request(invalid))).status, 400);
  assert.equal(h.calls.length, 0); assert.deepEqual(h.accounting.calls.settle.map(call => call.state), ['failed']);
  assert.equal(h.accounting.calls.unknown.length, 0);
});

test('all four exact models submit once, receive provider-bound receipts, and poll authenticated status plus result', async () => {
  for (const modelId of ['seedream-5-pro', 'seedream-5-5', 'nano-banana-2-1', 'seedance-2-5']) {
    const h = harness(), response = await h.api.generate(request(input(modelId)));
    assert.equal(response.status, 202);
    const { receipt } = await response.json();
    const signed = verifyJobReceipt(receipt, OWNER, h.configuration, NOW);
    assert.equal(signed.providerId, 'sume'); assert.equal(signed.modelId, modelId);
    assert.equal(h.calls.length, 1); assert.equal(h.calls[0].init.method, 'POST');
    const key = h.calls[0].init.headers['Idempotency-Key'];
    assert.match(key, /^canvas-[a-f0-9]{64}$/); assert.ok(!key.includes(OWNER)); assert.ok(!key.includes(input().operationId));
    const status = await h.api.status(statusRequest(receipt));
    assert.equal(status.status, 200); assert.equal((await status.json()).state, 'succeeded');
    assert.equal(h.calls.length, 3); assert.ok(h.calls.slice(1).every(call => call.init.method === 'GET'));
    assert.equal(status.headers.get('cache-control'), 'private, no-store');
  }
});

test('idempotency is stable for one owner intent and changes across owners without leaking either identity', async () => {
  const first = harness(); await first.api.generate(request(input())); await first.api.generate(request(input()));
  assert.equal(first.calls.length, 1); assert.equal(first.accounting.calls.reserve.length, 2);
  const other = harness({ owner: { id: OTHER } }); await other.api.generate(request(input()));
  assert.notEqual(first.calls[0].init.headers['Idempotency-Key'], other.calls[0].init.headers['Idempotency-Key']);
});

test('changing selected providers never rewrites or routes legacy receipts to Sume', async () => {
  for (const [providerId, modelId, expectedHost] of [['kie', 'seedream-5-pro', 'api.kie.ai'], ['beat', 'seedance-2-5', 'api.beatapi.io'], ['opensand', 'seedance-2-5', null]]) {
    const h = harness();
    const receipt = signJobReceipt({ v: 1, ownerId: OWNER, providerId, modelId, taskId: 'legacy_task', issuedAt: NOW }, h.configuration);
    assert.equal(verifyJobReceipt(receipt, OWNER, h.configuration, NOW).providerId, providerId);
    const response = await h.api.status(statusRequest(receipt));
    assert.equal(response.status, expectedHost ? 200 : 503);
    if (expectedHost) { assert.equal(h.calls.length, 1); assert.equal(new URL(h.calls[0].url).hostname, expectedHost); }
    else assert.equal(h.calls.length, 0);
  }
});

test('Sume keeps owner and reference restrictions and rejects unsupported audio before any paid POST', async () => {
  for (const [user, status] of [[null, 401], [{ id: OTHER }, 202]]) {
    const h = harness({ owner: null, user }); assert.equal((await h.api.generate(request(input()))).status, status); assert.equal(h.calls.length, status === 202 ? 1 : 0);
  }
  const image = `canvas/${OWNER}/11111111-1111-4111-8111-111111111111.png`, audio = `canvas/${OWNER}/22222222-2222-4222-8222-222222222222.m4a`;
  for (const references of [[{ kind: 'audio', assetKey: audio, durationSeconds: 5 }], [{ kind: 'image', assetKey: image }, { kind: 'audio', assetKey: audio, durationSeconds: 5 }]]) {
    const h = harness(); assert.equal((await h.api.generate(request({ ...input(), references }))).status, 400); assert.equal(h.calls.length, 0);
  }
  const h = harness(); const forged = signJobReceipt({ v: 1, ownerId: OTHER, providerId: 'sume', modelId: 'seedance-2-5', taskId: 'job_other', issuedAt: NOW }, h.configuration);
  assert.equal((await h.api.status(statusRequest(forged))).status, 403); assert.equal(h.calls.length, 0);
});
