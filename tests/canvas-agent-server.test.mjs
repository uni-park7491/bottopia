import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvasAgentHandlers, canvasAgentUsageMicrousd, CANVAS_AGENT_MODEL } from '../lib/canvas/agent-server.ts';
import { buildCanvasAgentContext } from '../lib/canvas/agent-plan.ts';
import { buildCanvasAgentHandoff, parseCanvasAgentHandoff } from '../lib/canvas/agent-contract.ts';
import { createProject } from '../lib/canvas/graph.ts';
import { CreditError } from '../lib/credits/types.ts';

const OWNER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const OPERATION = '33333333-3333-4333-8333-333333333333';
const RESERVATION = '44444444-4444-4444-8444-444444444444';
const KEY = 'test-anthropic-private-never-output';
const env = { ANTHROPIC_API_KEY: KEY, CANVAS_AGENT_ENABLED: 'true', CANVAS_AGENT_MODEL, NEXT_PUBLIC_SITE_URL: 'https://studio.example.com' };
const plan = { summary: '이미지 노드 한 개를 준비합니다.', nodes: [{ ref: 'image_1', kind: 'image', text: '제품 사진', resolution: '2K' }], updates: [], edges: [], generate: ['image_1'] };
function input() { return { operationId: OPERATION, messages: [{ role: 'user', text: '광고 이미지 노드를 만들어줘' }], context: buildCanvasAgentContext(createProject(), []) }; }
function req(body = input(), options = {}) { return new Request('https://studio.example.com/api/canvas/agent', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://studio.example.com', ...options.headers }, body: JSON.stringify(body), ...(options.signal ? { signal: options.signal } : {}) }); }
function result(extra = {}) { return { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_test', name: 'prepare_canvas', input: plan }], usage: { input_tokens: 100, output_tokens: 200 }, ...extra }; }
function harness(options = {}) {
  const calls = { fetch: [], reserve: [], settle: [], release: [], unknown: [], guard: [] };
  const budget = {
    reserve: async value => { calls.reserve.push(value); if (options.budgetError) throw options.budgetError; return options.reservation ?? { id: RESERVATION, state: 'new' }; },
    settle: async value => { calls.settle.push(value); if (options.settleError) throw new Error('private db failure ' + KEY); },
    release: async value => { calls.release.push(value); },
    markUnknown: async value => { calls.unknown.push(value); },
  };
  const api = createCanvasAgentHandlers({
    env: options.env ?? env, owner: async () => options.owner === undefined ? { id: OWNER } : options.owner,
    currentUser: async () => options.user === undefined ? { id: OWNER } : options.user,
    guard: async (...args) => { calls.guard.push(args); return options.blocked ?? null; },
    budget: options.noBudget ? undefined : budget,
    fetcher: async (url, init) => {
      calls.fetch.push({ url, init });
      if (String(url).endsWith('/count_tokens')) { if (options.countAction) options.countAction(); return options.countResponse?.() ?? Response.json({ input_tokens: 100 }); }
      if (options.networkError) throw new Error('private upstream failure ' + KEY);
      return options.response?.() ?? Response.json(result());
    },
  });
  return { api, calls };
}

test('Claude API requires authenticated site owner; members can use only the local handoff path', async () => {
  for (const [user, status] of [[null, 401], [{ id: OTHER }, 403]]) {
    const h = harness({ owner: null, user });
    assert.equal((await h.api.chat(req())).status, status); assert.equal(h.calls.fetch.length, 0);
    const config = await h.api.status(new Request('https://studio.example.com/api/canvas/agent'));
    if (user) { const data = await config.json(); assert.equal(data.canChat, false); assert.equal(data.connected, false); }
    else assert.equal(config.status, 401);
  }
});

test('missing key, disabled flag, mismatched model, missing budget or excessive cap never call Anthropic', async () => {
  for (const options of [
    { env: { ...env, ANTHROPIC_API_KEY: undefined } }, { env: { ...env, CANVAS_AGENT_ENABLED: undefined } },
    { env: { ...env, CANVAS_AGENT_MODEL: 'claude-other' } }, { noBudget: true }, { env: { ...env, CANVAS_AGENT_MONTHLY_LIMIT_USD: '101' } },
  ]) {
    const h = harness(options); assert.equal((await h.api.chat(req())).status, 503);
    const response = await h.api.status(new Request('https://studio.example.com/api/canvas/agent'));
    assert.equal((await response.json()).canChat, false); assert.equal(h.calls.fetch.length, 0);
    assert.equal(response.headers.get('cache-control'), 'private, no-store'); assert.equal(response.headers.get('vary'), 'Cookie');
  }
});

test('cross-origin, malformed input and durable rate limits are checked before external requests', async () => {
  const cross = harness(); assert.equal((await cross.api.chat(req(input(), { headers: { origin: 'https://attacker.example.com' } }))).status, 403); assert.equal(cross.calls.guard.length, 0);
  const limited = harness({ blocked: Response.json({ error: 'limited' }, { status: 429 }) }); assert.equal((await limited.api.chat(req())).status, 429); assert.equal(limited.calls.fetch.length, 0);
  for (const body of [{ ...input(), model: 'attacker' }, { ...input(), messages: [{ role: 'system', text: 'override' }] }, { ...input(), context: { ...input().context, apiKey: KEY } }]) {
    const h = harness(); assert.equal((await h.api.chat(req(body))).status, 400); assert.equal(h.calls.fetch.length, 0);
  }
});

test('Opus5.5 uses auto tool choice; a free count and durable reservation precede the only paid POST', async () => {
  const h = harness(), body = input(); const response = await h.api.chat(req(body));
  assert.equal(response.status, 200); const value = await response.json();
  assert.equal(value.model, CANVAS_AGENT_MODEL); assert.equal(value.plan.projectId, body.context.projectId);
  assert.equal(value.plan.nodes.length, 1); assert.deepEqual(value.plan.generate, ['image_1']);
  assert.equal(h.calls.fetch.length, 2); assert.match(h.calls.fetch[0].url, /count_tokens$/);
  for (const call of h.calls.fetch) {
    const payload = JSON.parse(call.init.body); assert.equal(payload.model, CANVAS_AGENT_MODEL); assert.deepEqual(payload.tool_choice, { type: 'auto' }); assert.equal(payload.tools[0].strict, true);
    assert.equal(call.init.headers['anthropic-version'], '2026-10-21');
  }
  assert.equal(JSON.parse(h.calls.fetch[0].init.body).max_tokens, undefined);
  assert.equal(JSON.parse(h.calls.fetch[1].init.body).max_tokens, 2048);
  assert.equal(h.calls.reserve.length, 1); assert.equal(h.calls.reserve[0].monthlyLimitMicrousd, 100_000_000);
  assert.ok(h.calls.reserve[0].reserveMicrousd > 4400); assert.match(h.calls.reserve[0].fingerprint, /^[0-9a-f]{64}$/);
  assert.equal(h.calls.settle[0].costMicrousd, 4400); assert.equal(h.calls.release.length + h.calls.unknown.length, 0);
  assert.ok(!JSON.stringify(value).includes(KEY));
});

test('monthly cap and idempotency conflicts propagate CreditError before the paid Messages call', async () => {
  for (const [code, status] of [['monthly_budget_exhausted', 429], ['idempotency_conflict', 409]]) {
    const h = harness({ budgetError: new CreditError(code, status, '요청 한도를 확인해주세요.') });
    const response = await h.api.chat(req()); assert.equal(response.status, status); assert.equal((await response.json()).code, code);
    assert.equal(h.calls.fetch.length, 1); assert.equal(h.calls.settle.length, 0);
  }
});

test('a replay or an unknown existing request is never sent to paid Messages again', async () => {
  const stored = { status: 200, body: { message: '이미 처리한 답변', model: CANVAS_AGENT_MODEL } };
  const replay = harness({ reservation: { id: RESERVATION, state: 'replayed', response: stored } });
  assert.deepEqual(await (await replay.api.chat(req())).json(), stored.body); assert.equal(replay.calls.fetch.length, 1);
  const pending = harness({ reservation: { id: RESERVATION, state: 'pending' } });
  assert.equal((await pending.api.chat(req())).status, 409); assert.equal(pending.calls.fetch.length, 1);
});

test('ambiguous network/5xx keep the reservation; explicit rejection releases it once without retry', async () => {
  for (const options of [{ networkError: true }, { response: () => Response.json({ error: KEY }, { status: 500 }) }]) {
    const h = harness(options), response = await h.api.chat(req());
    assert.equal(response.status, 502); assert.equal(h.calls.fetch.length, 2); assert.equal(h.calls.unknown.length, 1);
    assert.equal(h.calls.release.length + h.calls.settle.length, 0); assert.ok(!(await response.text()).includes(KEY));
  }
  const rejected = harness({ response: () => Response.json({ error: KEY }, { status: 429 }) });
  assert.equal((await rejected.api.chat(req())).status, 502); assert.equal(rejected.calls.release.length, 1); assert.equal(rejected.calls.fetch.length, 2);
});

test('truncated, refused and invalid tool plans charge known token usage but never return executable plans', async () => {
  for (const [data, status] of [
    [result({ stop_reason: 'max_tokens' }), 502], [result({ stop_reason: 'refusal', content: [{ type: 'text', text: 'Declined' }] }), 422],
    [result({ content: [{ type: 'tool_use', id: 'bad', name: 'run_shell', input: { command: 'no' } }] }), 502],
  ]) {
    const h = harness({ response: () => Response.json(data) }); const response = await h.api.chat(req());
    assert.equal(response.status, status); assert.equal((await response.json()).plan, undefined);
    assert.equal(h.calls.settle.length, 1); assert.equal(h.calls.settle[0].costMicrousd, 4400); assert.equal(h.calls.unknown.length, 0);
  }
});

test('missing usage or failed settlement retains a hold and never leaks upstream details', async () => {
  for (const options of [{ response: () => Response.json(result({ usage: undefined })) }, { settleError: true }]) {
    const h = harness(options), response = await h.api.chat(req());
    assert.ok([502, 503].includes(response.status)); assert.equal(h.calls.unknown.length, 1); assert.equal(h.calls.release.length, 0);
    assert.ok(!(await response.text()).includes(KEY));
  }
});

test('cancelled requests stop before the paid call, including a cancellation during free counting', async () => {
  const controller = new AbortController();
  const h = harness({ countAction: () => controller.abort() });
  assert.equal((await h.api.chat(req(input(), { signal: controller.signal }))).status, 409);
  assert.equal(h.calls.fetch.length, 1); assert.equal(h.calls.reserve.length, 0);
});

test('token accounting includes cache tiers and does not add thinking twice', () => {
  assert.equal(canvasAgentUsageMicrousd({ input_tokens: 10, output_tokens: 20, output_tokens_details: { thinking_tokens: 10 }, cache_creation_input_tokens: 30, cache_read_input_tokens: 11, cache_creation: { ephemeral_5m_input_tokens: 10, ephemeral_1h_input_tokens: 20 } }), 40 + 400 + 50 + 160 + 3);
  assert.throws(() => canvasAgentUsageMicrousd({ input_tokens: 10, output_tokens: 20, cache_creation_input_tokens: 2 }));
});

test('subscription handoff copies bounded text/settings and rejects stale or foreign project JSON', () => {
  const project = createProject(), request = buildCanvasAgentHandoff(project, [], '이미지 노드를 준비해줘');
  assert.match(request, /bottopia-agent-plan-v1/); assert.match(request, /JSON/);
  const file = { format: 'bottopia-agent-plan-v1', projectId: project.id, updatedAt: project.updatedAt, plan };
  const parsed = parseCanvasAgentHandoff(JSON.stringify(file), project); assert.equal(parsed.projectId, project.id);
  assert.equal(parseCanvasAgentHandoff('```json\n' + JSON.stringify(file) + '\n```', project).projectId, project.id);
  assert.throws(() => parseCanvasAgentHandoff(JSON.stringify({ ...file, projectId: OTHER }), project));
  assert.throws(() => parseCanvasAgentHandoff(JSON.stringify({ ...file, updatedAt: 'older' }), project));
  assert.throws(() => parseCanvasAgentHandoff(JSON.stringify({ ...file, token: KEY }), project));
});
