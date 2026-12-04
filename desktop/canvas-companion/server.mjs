import http from 'node:http';
import { randomInt, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createProviders } from './providers.mjs';
import { CompanionError, DEFAULT_PORT, DEFAULT_SITE_ORIGIN, MAX_BODY_BYTES, PROTOCOL, PROVIDERS, fail, object, parsePlan, parseRequest, sameSecret, secret, siteOrigin } from './protocol.mjs';

const PAIR_MS = 120000;
const SESSION_MS = 1800000;
const NONCE = /^[A-Za-z0-9_-]{43}$/;
const uuid = /^[0-9a-f-]{36}$/i;
const iso = value => new Date(value).toISOString();

export function createCompanion({ origin = DEFAULT_SITE_ORIGIN, port = DEFAULT_PORT, providers = createProviders(), now = Date.now, adminToken = secret() } = {}) {
  const allowedOrigin = siteOrigin(origin);
  const pairings = new Map(); const sessions = new Map(); const rates = new Map();
  let busy = false; let localOrigin;
  function rate(key, limit) {
    const time = now(); const current = rates.get(key);
    const value = current && current.until > time ? current : { count: 0, until: time + 60000 };
    rates.set(key, value);
    if (++value.count > limit) fail('rate-limit', '잠시 후 다시 시도해주세요.', 429);
  }
  function cleanup() {
    for (const [id, p] of pairings) if (p.expiresAt <= now()) pairings.delete(id);
    for (const [id, s] of sessions) if (s.expiresAt <= now()) { s.controller?.abort(); sessions.delete(id); }
    for (const [key, r] of rates) if (r.until <= now()) rates.delete(key);
  }
  function bearer(req) {
    const header = req.headers.authorization;
    if (typeof header !== 'string' || !/^Bearer [A-Za-z0-9_-]{43}$/.test(header)) fail('authorization', 'Mac 연결을 다시 승인해주세요.', 401);
    return header.slice(7);
  }
  function session(req) {
    const token = bearer(req);
    const entry = [...sessions.values()].find(value => sameSecret(value.token, token));
    if (!entry || entry.expiresAt <= now() || entry.origin !== req.headers.origin) fail('authorization', 'Mac 연결이 만료됐습니다. 다시 승인해주세요.', 401);
    return entry;
  }
  function admin(req) {
    if (req.headers.origin !== localOrigin || !sameSecret(bearer(req), adminToken)) fail('authorization', '터미널에 표시된 Mac 승인 화면을 열어주세요.', 401);
  }
  function containsSecret(value) {
    const text = JSON.stringify(value);
    return text.includes(adminToken) || [...sessions.values()].some(s => text.includes(s.token));
  }
  function headers(res, cors) {
    res.setHeader('Cache-Control', 'no-store'); res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (cors) { res.setHeader('Access-Control-Allow-Origin', allowedOrigin); res.setHeader('Vary', 'Origin'); }
  }
  function json(res, status, value) { if (res.destroyed || res.writableEnded) return; res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(value)); }
  async function body(req) {
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] ?? '')) fail('content-type', 'JSON 요청만 지원합니다.', 415);
    const length = req.headers['content-length'];
    if (length && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) fail('size', '요청은 128KB 이하로 줄여주세요.', 413);
    let size = 0; const chunks = [];
    for await (const chunk of req) { size += chunk.length; if (size > MAX_BODY_BYTES) fail('size', '요청은 128KB 이하로 줄여주세요.', 413); chunks.push(chunk); }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { fail('json', 'JSON 형식을 확인해주세요.'); }
  }
  const server = http.createServer(async (req, res) => {
    const host = `127.0.0.1:${server.address()?.port}`;
    const isLocal = req.socket.remoteAddress === '127.0.0.1' || req.socket.remoteAddress === '::ffff:127.0.0.1';
    const web = req.headers.origin === allowedOrigin;
    headers(res, web);
    try {
      cleanup();
      if (!isLocal || req.headers.host !== host) fail('host', '이 Mac의 loopback 주소만 지원합니다.', 403);
      if (typeof req.url !== 'string' || !req.url.startsWith('/') || req.url.includes('?') || req.url.includes('#')) fail('route', '지원하지 않는 주소입니다.', 404);
      if (req.url === '/' && req.method === 'GET') {
        if (req.headers.origin && req.headers.origin !== localOrigin) fail('origin', 'Mac에서 승인 화면을 직접 열어주세요.', 403);
        const nonce = secret();
        res.setHeader('Content-Security-Policy', `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`);
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        const html = await readFile(new URL('./approval.html', import.meta.url), 'utf8');
        res.end(html.replaceAll('__CSP_NONCE__', nonce)); return;
      }
      if (req.url.startsWith('/local/')) {
        if (req.method !== 'POST') fail('method', '지원하지 않는 방식입니다.', 405);
        admin(req); rate('admin', 180);
        if (req.url === '/local/state') {
          object(await body(req), []);
          json(res, 200, { protocol: PROTOCOL, origin: allowedOrigin,
            pending: [...pairings.values()].filter(p => p.phase === 'pending').map(p => ({ requestId: p.id, code: p.code, provider: p.provider, origin: p.origin, expiresAt: iso(p.expiresAt) })),
            sessions: [...sessions.values()].map(s => ({ id: s.id, provider: s.provider, origin: s.origin, expiresAt: iso(s.expiresAt), running: Boolean(s.controller) })) }); return;
        }
        if (req.url === '/local/decision') {
          const input = object(await body(req), ['requestId', 'decision']);
          const p = pairings.get(input.requestId);
          if (!p || p.phase !== 'pending' || !['approve', 'deny'].includes(input.decision)) fail('pairing', '현재 연결 요청을 다시 확인해주세요.', 409);
          if (input.decision === 'deny') p.phase = 'denied';
          else {
            if (sessions.size >= 4) fail('session-limit', '기존 연결을 먼저 해제해주세요.', 429);
            const s = { id: randomUUID(), token: secret(), provider: p.provider, origin: p.origin, expiresAt: now() + SESSION_MS, requests: new Set(), controller: null };
            sessions.set(s.id, s); p.phase = 'approved'; p.session = s;
          }
          json(res, 200, { ok: true }); return;
        }
        if (req.url === '/local/revoke') {
          const input = object(await body(req), ['sessionId']); const s = sessions.get(input.sessionId);
          if (s) { s.controller?.abort(); sessions.delete(s.id); }
          for (const [id, p] of pairings) if (p.session?.id === input.sessionId) pairings.delete(id);
          json(res, 200, { ok: true }); return;
        }
        fail('route', '지원하지 않는 주소입니다.', 404);
      }
      if (!web) fail('origin', '시작할 때 승인한 localhost 사이트만 연결할 수 있습니다.', 403);
      if (req.method === 'OPTIONS') {
        if (!['/v1/pairing', '/v1/pairing/status', '/v1/status', '/v1/plan', '/v1/disconnect'].includes(req.url)) fail('route', '지원하지 않는 주소입니다.', 404);
        const method = req.headers['access-control-request-method'];
        const requested = String(req.headers['access-control-request-headers'] ?? '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
        if (!['GET', 'POST'].includes(method) || requested.some(h => !['authorization', 'content-type'].includes(h))) fail('preflight', '지원하지 않는 브라우저 요청입니다.', 403);
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type');
        if (req.headers['access-control-request-private-network'] === 'true') res.setHeader('Access-Control-Allow-Private-Network', 'true');
        res.writeHead(204); res.end(); return;
      }
      rate('all-web', 240);
      if (req.url === '/v1/pairing' && req.method === 'POST') {
        rate('pair', 6);
        const input = object(await body(req), ['provider', 'clientNonce']);
        if (!PROVIDERS.includes(input.provider) || typeof input.clientNonce !== 'string' || !NONCE.test(input.clientNonce)) fail('pairing', '연결할 도구와 새 연결 식별자가 필요합니다.');
        if (pairings.size >= 8) fail('pairing-limit', '기존 연결 요청이 만료된 뒤 다시 시도해주세요.', 429);
        let code; do { code = String(randomInt(0, 1000000)).padStart(6, '0'); } while ([...pairings.values()].some(p => p.code === code));
        const p = { id: randomUUID(), provider: input.provider, clientNonce: input.clientNonce, origin: allowedOrigin, code, phase: 'pending', expiresAt: now() + PAIR_MS };
        pairings.set(p.id, p);
        json(res, 201, { requestId: p.id, code: p.code, expiresAt: iso(p.expiresAt) }); return;
      }
      if (req.url === '/v1/pairing/status' && req.method === 'POST') {
        const input = object(await body(req), ['requestId', 'clientNonce']);
        if (typeof input.requestId !== 'string' || !uuid.test(input.requestId) || typeof input.clientNonce !== 'string' || !NONCE.test(input.clientNonce)) fail('pairing', '연결 요청 형식을 확인해주세요.');
        const p = pairings.get(input.requestId);
        if (!p || !sameSecret(p.clientNonce, input.clientNonce)) { json(res, 200, { phase: 'expired', expiresAt: iso(now()) }); return; }
        if (p.phase === 'approved' && sessions.has(p.session.id)) json(res, 200, { phase: 'approved', sessionToken: p.session.token, expiresAt: iso(p.session.expiresAt) });
        else json(res, 200, { phase: p.phase === 'approved' ? 'expired' : p.phase, expiresAt: iso(p.expiresAt) });
        return;
      }
      const s = session(req);
      if (req.url === '/v1/status' && req.method === 'GET') {
        rate(`status:${s.id}`, 12);
        json(res, 200, { protocol: PROTOCOL, ...await providers.status(s.provider), expiresAt: iso(s.expiresAt) }); return;
      }
      if (req.url === '/v1/disconnect' && req.method === 'POST') {
        object(await body(req), []); s.controller?.abort(); sessions.delete(s.id);
        for (const [id, p] of pairings) if (p.session?.id === s.id) pairings.delete(id);
        json(res, 200, { ok: true }); return;
      }
      if (req.url === '/v1/plan' && req.method === 'POST') {
        const input = parseRequest(await body(req));
        if (containsSecret(input)) fail('credential', '연결 코드를 작업 자료에 넣지 마세요.');
        if (busy) fail('busy', '이 Mac에서 진행 중인 작업을 먼저 마쳐주세요.', 409);
        if (s.requests.has(input.requestId)) fail('duplicate', '이미 시도한 요청입니다. 결과를 확인한 뒤 새 작업으로 요청해주세요.', 409);
        if (s.requests.size >= 32) fail('session-limit', '새 Mac 연결을 승인해주세요.', 429);
        rate(`plan:${s.id}`, 4); s.requests.add(input.requestId); busy = true;
        const controller = new AbortController(); s.controller = controller;
        const closed = () => { if (!res.writableEnded) controller.abort(); };
        res.on('close', closed);
        const timer = setTimeout(() => controller.abort(), 120000); timer.unref();
        try {
          const value = await providers.plan(s.provider, input, controller.signal);
          if (controller.signal.aborted || !sessions.has(s.id) || s.expiresAt <= now()) fail('cancelled', '연결이 종료돼 작업을 중단했습니다.', 409);
          const plan = parsePlan(value, input.context);
          if (containsSecret(plan) || /sk-ant-|sk-proj-|sk-[A-Za-z0-9_-]{24,}|Bearer\s+[A-Za-z0-9._-]{20,}/i.test(JSON.stringify(plan))) fail('credential', '응답에 인증 정보로 보이는 내용이 있어 전달하지 않았습니다.', 502);
          json(res, 200, { provider: s.provider, message: plan.summary, plan });
        } finally { clearTimeout(timer); res.off('close', closed); s.controller = null; busy = false; }
        return;
      }
      fail('route', '지원하지 않는 주소입니다.', 404);
    } catch (error) {
      const safe = error instanceof CompanionError ? error : new CompanionError('internal', '로컬 연결 상태를 확인해주세요.', 500);
      json(res, safe.status, { error: { code: safe.code, message: safe.message } });
    }
  });
  server.requestTimeout = 150000; server.headersTimeout = 10000; server.keepAliveTimeout = 5000;
  server.on('clientError', (_error, socket) => socket.destroy());
  const sweep = setInterval(cleanup, 15000); sweep.unref();
  return {
    server,
    async listen() { await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); }); localOrigin = `http://127.0.0.1:${server.address().port}`; return { origin: localOrigin, siteOrigin: allowedOrigin, approvalUrl: `${localOrigin}/#${adminToken}` }; },
    async close() { clearInterval(sweep); for (const s of sessions.values()) s.controller?.abort(); sessions.clear(); pairings.clear(); await new Promise(resolve => server.close(resolve)); },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let app;
  try {
    const args = process.argv.slice(2);
    if (args.length && (args.length !== 2 || args[0] !== '--site-origin')) fail('arguments', '사용법: node server.mjs [--site-origin http://localhost:3000]');
    app = createCompanion({ origin: args[1] ?? DEFAULT_SITE_ORIGIN });
    const info = await app.listen();
    console.log(`BOTTOPIA 개인 개발용 캔버스 연결기\n허용 사이트: ${info.siteOrigin}\nMac 승인 화면(공유하지 마세요): ${info.approvalUrl}\n종료: Ctrl+C\n키·로그인 토큰을 홈페이지나 연결기에 입력하지 마세요.`);
    const stop = async () => { await app.close(); process.exit(0); };
    process.once('SIGINT', stop); process.once('SIGTERM', stop);
  } catch { console.error('연결기를 시작하지 못했습니다. Node 24 이상, 사용법, localhost 주소와 포트 47841 상태를 확인해주세요.'); process.exitCode = 1; }
}
