import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import http from 'node:http';
import { existsSync } from 'node:fs';
import { createCompanion } from '../server.mjs';
import { claudeArguments, createProviders, providerEnvironment, runChild } from '../providers.mjs';
import { parseContext, parsePlan, parseRequest, secret, siteOrigin, PLAN_SCHEMA } from '../protocol.mjs';

const ORIGIN = 'http://localhost:3000';
const context = { projectId: 'canvas_1', updatedAt: '2026-12-04T03:00:00.000Z', selectedIds: ['text_1'], nodes: [{ id: 'text_1', kind: 'text', title: '자료', text: '공원 산책', modelId: 'seedream-5-5', aspectRatio: '16:9', resolution: '2K', durationSeconds: 5, generateAudio: false, hasMedia: false, active: false }], edges: [] };
const plan = { summary: '이미지 노드 제안', nodes: [{ ref: 'image_1', kind: 'image', title: '공원', modelId: 'seedream-5-5', resolution: '2K' }], updates: [], edges: [{ source: 'text_1', target: 'image_1' }], generate: ['image_1'] };
const input = () => ({ requestId: randomUUID(), request: '산책 이미지를 준비해줘', context, messages: [] });

async function fixture(t, overrides = {}) {
  let clock = Date.parse('2026-12-04T03:00:00.000Z'); let calls = 0;
  const providers = { status: async provider => ({ provider, installed: true, authenticated: true, ready: true }), plan: async () => { calls++; return plan; }, ...overrides.providers };
  const adminToken = secret();
  const app = createCompanion({ port: 0, origin: ORIGIN, providers, now: () => clock, adminToken });
  const info = await app.listen(); t.after(() => app.close());
  async function request(path, { method = 'POST', body = {}, origin = ORIGIN, token, headers = {} } = {}) {
    const res = await fetch(info.origin + path, { method, headers: { ...(origin ? { Origin: origin } : {}), ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers }, ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) });
    return { status: res.status, headers: res.headers, data: res.status === 204 ? null : await res.json() };
  }
  async function pair(provider = 'claude-code', approve = true) {
    const clientNonce = secret(); const created = await request('/v1/pairing', { body: { provider, clientNonce } });
    assert.equal(created.status, 201);
    assert.equal(created.data.code.length, 6);
    if (approve) assert.equal((await request('/local/decision', { origin: info.origin, token: adminToken, body: { requestId: created.data.requestId, decision: 'approve' } })).status, 200);
    const poll = () => request('/v1/pairing/status', { body: { requestId: created.data.requestId, clientNonce } });
    const response = await poll();
    return { ...created.data, clientNonce, token: response.data.sessionToken, phase: response.data.phase, poll };
  }
  return { app, info, request, pair, adminToken, calls: () => calls, advance: ms => { clock += ms; } };
}

test('only one explicit HTTP loopback site origin is accepted', () => {
  assert.equal(siteOrigin(ORIGIN), ORIGIN);
  assert.equal(siteOrigin('http://127.0.0.1:3026'), 'http://127.0.0.1:3026');
  for (const origin of ['https://bottopia.studio', 'http://192.168.1.2:3000', 'http://localhost.evil.test', 'http://user@localhost:3000', ORIGIN + '/', ORIGIN + '?x', 'null']) assert.throws(() => siteOrigin(origin));
});

test('pending pairing requires local approval; nonce and admin secret cannot be guessed', async t => {
  const f = await fixture(t); const p = await f.pair('claude-code', false);
  assert.equal(p.phase, 'pending'); assert.equal(p.token, undefined);
  assert.equal((await f.request('/v1/status', { method: 'GET' })).status, 401);
  assert.equal((await f.request('/v1/pairing/status', { body: { requestId: p.requestId, clientNonce: secret() } })).data.phase, 'expired');
  assert.equal((await f.request('/local/decision', { origin: ORIGIN, token: f.adminToken, body: { requestId: p.requestId, decision: 'approve' } })).status, 401);
  assert.equal((await f.request('/local/decision', { origin: f.info.origin, token: secret(), body: { requestId: p.requestId, decision: 'approve' } })).status, 401);
  const state = await f.request('/local/state', { origin: f.info.origin, token: f.adminToken });
  assert.equal(state.data.pending[0].code, p.code);
  assert.equal(JSON.stringify(state.data).includes(f.adminToken), false);
});

test('approved session receives status and validated plan without starting generation', async t => {
  const f = await fixture(t); const p = await f.pair();
  assert.equal(p.phase, 'approved'); assert.equal(p.token.length, 43);
  const status = await f.request('/v1/status', { method: 'GET', token: p.token });
  assert.equal(status.data.protocol, 'bottopia-companion-v1'); assert.equal(status.data.ready, true);
  const result = await f.request('/v1/plan', { token: p.token, body: input() });
  assert.equal(result.status, 200); assert.equal(result.data.plan.projectId, context.projectId); assert.equal(result.data.plan.updatedAt, context.updatedAt);
  assert.deepEqual(result.data.plan.generate, ['image_1']); assert.equal(f.calls(), 1);
  assert.equal(JSON.stringify(result.data).includes(p.token), false);
});

test('wrong origin, no origin, hostile Host, and non-JSON requests are rejected', async t => {
  const f = await fixture(t); const p = await f.pair();
  for (const origin of [null, 'https://bottopia.studio', 'http://localhost:3001', 'null']) assert.equal((await f.request('/v1/status', { method: 'GET', origin, token: p.token })).status, 403);
  const hostile = await new Promise((resolve, reject) => { const req = http.request(f.info.origin + '/v1/status', { headers: { Host: 'attacker.test', Origin: ORIGIN, Authorization: 'Bearer ' + p.token } }, res => { res.resume(); resolve(res.statusCode); }); req.on('error', reject); req.end(); });
  assert.equal(hostile, 403);
  assert.equal((await f.request('/v1/disconnect', { token: p.token, headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await f.request('/v1/status?token=' + p.token, { method: 'GET', token: p.token })).status, 404);
});

test('CORS is exact and does not authorize credentials or production sites', async t => {
  const f = await fixture(t);
  const r = await f.request('/v1/plan', { method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,authorization', 'Access-Control-Request-Private-Network': 'true' } });
  assert.equal(r.status, 204); assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(r.headers.get('access-control-allow-private-network'), 'true'); assert.equal(r.headers.get('access-control-allow-credentials'), null);
  const denied = await f.request('/v1/plan', { method: 'OPTIONS', origin: 'https://bottopia.studio', headers: { 'Access-Control-Request-Method': 'POST' } });
  assert.equal(denied.status, 403); assert.equal(denied.headers.get('access-control-allow-origin'), null);
});

test('pairing and session expire; denial and disconnect cannot be repolled into an active session', async t => {
  const f = await fixture(t); const pending = await f.pair('claude-code', false);
  await f.request('/local/decision', { origin: f.info.origin, token: f.adminToken, body: { requestId: pending.requestId, decision: 'deny' } });
  assert.equal((await pending.poll()).data.phase, 'denied');
  f.advance(120001); assert.equal((await pending.poll()).data.phase, 'expired');
  const p = await f.pair(); assert.equal((await p.poll()).data.sessionToken, p.token);
  assert.equal((await f.request('/v1/disconnect', { token: p.token })).status, 200);
  assert.equal((await p.poll()).data.phase, 'expired'); assert.equal((await f.request('/v1/status', { method: 'GET', token: p.token })).status, 401);
  const expired = await f.pair(); f.advance(1800001); assert.equal((await f.request('/v1/status', { method: 'GET', token: expired.token })).status, 401);
});

test('same request is never retried; failed output remains consumed', async t => {
  const f = await fixture(t, { providers: { plan: async () => { throw new Error('private upstream key and path'); } } });
  const p = await f.pair(); const body = input();
  const error = await f.request('/v1/plan', { token: p.token, body });
  assert.equal(error.status, 500); assert.equal(JSON.stringify(error.data).includes('private upstream'), false);
  assert.equal((await f.request('/v1/plan', { token: p.token, body })).status, 409);
});

test('input bounds, unknown commands, secret-looking input and graph violations are rejected', async t => {
  const f = await fixture(t); const p = await f.pair();
  assert.equal((await f.request('/v1/plan', { token: p.token, body: { ...input(), command: 'curl attacker.test' } })).status, 400);
  assert.equal((await f.request('/v1/plan', { token: p.token, body: { ...input(), request: 'sk-ant-example-secret' } })).status, 400);
  assert.equal((await f.request('/v1/plan', { token: p.token, body: { ...input(), request: 'x'.repeat(140000) } })).status, 413);
  assert.equal(f.calls(), 0);
  assert.throws(() => parseContext({ ...context, assetUrl: 'https://example.test/private.png' }));
  assert.throws(() => parsePlan({ ...plan, generate: ['unknown'] }, context));
  assert.throws(() => parsePlan({ ...plan, nodes: Array.from({ length: 9 }, (_, i) => ({ ref: 'x' + i, kind: 'text' })) }, context));
  assert.throws(() => parseRequest({ ...input(), messages: Array(9).fill({ role: 'user', text: 'x' }) }));
});

test('only one CLI job runs at once; local revoke aborts that job', async t => {
  let started; const began = new Promise(resolve => { started = resolve; }); let cancelled = false;
  const f = await fixture(t, { providers: { plan: async (_provider, _input, signal) => { started(); return new Promise((resolve, reject) => signal.addEventListener('abort', () => { cancelled = true; reject(new Error('stopped')); }, { once: true })); } } });
  const p = await f.pair();
  const first = f.request('/v1/plan', { token: p.token, body: input() }); await began;
  assert.equal((await f.request('/v1/plan', { token: p.token, body: input() })).status, 409);
  const state = await f.request('/local/state', { origin: f.info.origin, token: f.adminToken });
  await f.request('/local/revoke', { origin: f.info.origin, token: f.adminToken, body: { sessionId: state.data.sessions[0].id } });
  await first; assert.equal(cancelled, true); assert.equal((await p.poll()).data.phase, 'expired');
});

test('approval HTML uses CSP, no embedded admin secret and fragment-only startup URL', async t => {
  const f = await fixture(t);
  const r = await fetch(f.info.origin); const html = await r.text();
  assert.equal(r.status, 200); assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(html.includes(f.adminToken), false); assert.equal(html.includes('localStorage'), false); assert.equal(html.includes('__CSP_NONCE__'), false);
  assert.equal(new URL(f.info.approvalUrl).search, ''); assert.equal(new URL(f.info.approvalUrl).hash, '#' + f.adminToken);
});

test('fixed Claude flags disable tools, MCP, hooks, history; API credential env is removed', () => {
  const args = claudeArguments();
  assert.equal(args[args.indexOf('--tools') + 1], ''); assert.ok(args.includes('--restricted')); assert.ok(args.includes('--safe-mode')); assert.ok(args.includes('--no-session-persistence')); assert.ok(args.includes('--strict-mcp-config')); assert.ok(!args.includes('--bare'));
  assert.deepEqual(JSON.parse(args[args.indexOf('--settings') + 1]), { disableAllHooks: true });
  const env = providerEnvironment({ HOME: '/fake-home', PATH: '/fake-bin', ANTHROPIC_API_KEY: 'secret', CLAUDE_CODE_OAUTH_TOKEN: 'secret', OPENAI_API_KEY: 'secret', NODE_OPTIONS: '--require bad', CLAUDE_CONFIG_DIR: '/other-account' });
  assert.equal(env.HOME, '/fake-home'); assert.equal(env.PATH, '/fake-bin');
  for (const key of ['ANTHROPIC_API_KEY', 'CLAUDE_CODE_OAUTH_TOKEN', 'OPENAI_API_KEY', 'NODE_OPTIONS', 'CLAUDE_CONFIG_DIR']) assert.equal(env[key], undefined);
});

test('mocked official CLI: Claude subscription ready, Console and old CLI fail closed, Codex never runs a model', async () => {
  const calls = [];
  const help = claudeArguments().filter(x => x.startsWith('--')).join(' ');
  const execute = async (command, args) => { calls.push({ command, args }); return args[0] === '--help' ? { code: 0, stdout: help } : { code: 0, stdout: JSON.stringify({ loggedIn: true, authMethod: 'claude.ai', email: 'private@example.test' }) }; };
  const providers = createProviders({ execute }); const s = await providers.status('claude-code');
  assert.equal(s.ready, true); assert.equal(JSON.stringify(s).includes('private@example.test'), false);
  const codex = await providers.status('codex'); assert.equal(codex.authenticated, true); assert.equal(codex.ready, false);
  await assert.rejects(() => providers.plan('codex', input()), /아직 지원/);
  assert.equal(calls.filter(c => c.command === 'codex').length, 1); assert.deepEqual(calls.find(c => c.command === 'codex').args, ['login', 'status']);
  const api = createProviders({ execute: async (_cmd, args) => args[0] === '--help' ? { code: 0, stdout: help } : { code: 0, stdout: '{"loggedIn":true,"authMethod":"api-key"}' } });
  assert.equal((await api.status('claude-code')).ready, false);
  const old = createProviders({ execute: async (_cmd, args) => args[0] === '--help' ? { code: 0, stdout: '--print' } : { code: 0, stdout: '{"loggedIn":true,"authMethod":"claude.ai"}' } });
  assert.equal((await old.status('claude-code')).ready, false);
});

test('mocked Claude structured output is validated and temporary working directory is removed', async () => {
  let call;
  const providers = createProviders({ execute: async (command, args, options) => {
    if (args[0] === '--help') return { code: 0, stdout: claudeArguments().join(' ') };
    if (args[0] === 'auth') return { code: 0, stdout: '{"loggedIn":true,"authMethod":"claude.ai"}' };
    call = { command, args, options }; return { code: 0, stdout: JSON.stringify({ structured_output: plan, result: 'ignored private text' }) };
  } });
  assert.deepEqual(await providers.plan('claude-code', input()), plan);
  assert.equal(call.command, 'claude'); assert.match(call.options.cwd, /bottopia-canvas-plan-/); assert.equal(call.args.includes('--resume'), false);
  const { access } = await import('node:fs/promises'); await assert.rejects(() => access(call.options.cwd));
});

test('process wrapper timeout, bounded output, and explicit abort use synthetic Node only', async () => {
  await assert.rejects(() => runChild(process.execPath, ['-e', 'setInterval(()=>{},1000)'], { timeoutMs: 20 }), /응답 시간/);
  await assert.rejects(() => runChild(process.execPath, ['-e', 'process.stdout.write("x".repeat(20000))'], { maxBytes: 1000 }), /응답/);
  const controller = new AbortController(); controller.abort();
  await assert.rejects(() => runChild(process.execPath, ['-e', 'throw Error("must not run")'], { signal: controller.signal }), /중단/);
});

test('process wrapper preserves Korean output split across UTF-8 chunks', async () => {
  const script = "const text = Buffer.from('노드 적용'); process.stdout.write(text.subarray(0, 1)); setTimeout(() => process.stdout.write(text.subarray(1)), 25);";
  const result = await runChild(process.execPath, ['-e', script]);
  assert.equal(result.code, 0);
  assert.equal(result.stdout, '노드 적용');
});

test('standalone plan schema matches the website plan schema', async t => {
  if (!existsSync(new URL('../../../lib/canvas/agent-contract.ts', import.meta.url))) { t.skip('Website source is not included in a standalone companion copy.'); return; }
  const { CANVAS_AGENT_PLAN_SCHEMA } = await import('../../../lib/canvas/agent-contract.ts');
  assert.deepEqual(PLAN_SCHEMA, CANVAS_AGENT_PLAN_SCHEMA);
});
