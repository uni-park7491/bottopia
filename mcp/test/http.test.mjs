import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import entrypoint from '../src/server.mjs';
import { createHttpHandler } from '../src/http.mjs';

const token = 'FAKE_HTTP_OWNER_TOKEN_FOR_TESTS_ONLY_123456789';
const authorization = 'Bearer ' + token;
const initialize = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'boto-http-test', version: '1.0.0' } } };
const headers = { authorization, accept: 'application/json, text/event-stream', 'content-type': 'application/json' };

async function fixture(t, options = {}, handler = createHttpHandler(options)) {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  });
  return 'http://127.0.0.1:' + server.address().port;
}
async function post(base, body = initialize, extra = {}) {
  return fetch(base + '/mcp', { method: 'POST', headers, body: JSON.stringify(body), ...extra });
}

test('Vercel entrypoint is a function; public status is separate from MCP and discloses no configuration', async t => {
  assert.equal(typeof entrypoint, 'function');
  const base = await fixture(t, { env: {} });
  const status = await fetch(base);
  assert.equal(status.status, 200);
  assert.equal(status.headers.get('cache-control'), 'no-store');
  const body = await status.json();
  assert.equal(body.name, 'boto-studio');
  assert.equal(body.endpoint, '/mcp');
  assert.equal(body.mode, 'read-only');
  assert.equal(body.generationEnabled, false);
  assert.equal(JSON.stringify(body).includes(token), false);
  assert.equal((await fetch(base, { method: 'HEAD' })).status, 200);
  assert.equal((await fetch(base + '/other')).status, 404);
  assert.equal((await post(base)).status, 503);
  const importedEntry = await fixture(t, {}, entrypoint);
  assert.equal((await fetch(importedEntry)).status, 200); // Exercises the Vercel default export and lazy import.
});

test('missing, invalid and query-string tokens never create a tool service; malformed Origin is forbidden', async t => {
  let services = 0;
  const base = await fixture(t, {
    env: { BOTTOPIA_MCP_HTTP_TOKEN: token },
    serviceFactory: () => { services++; throw Error('NO_SERVICE_BEFORE_AUTH'); },
  });
  for (const value of ['', 'Bearer wrong', 'Basic ' + token, 'Bearer ' + token + '-wrong']) {
    const r = await post(base, initialize, { headers: { ...headers, authorization: value } });
    assert.equal(r.status, 401);
    assert.match(r.headers.get('www-authenticate'), /^Bearer /);
    assert.equal((await r.text()).includes(token), false);
  }
  assert.equal((await fetch(base + '/mcp?token=' + token, { method: 'POST', headers: { accept: headers.accept, 'content-type': 'application/json' }, body: JSON.stringify(initialize) })).status, 401);
  for (const origin of ['null', 'http://localhost:4000', 'https://attacker.example', 'https://allowed.example/path']) {
    assert.equal((await post(base, initialize, { headers: { ...headers, origin } })).status, 403);
  }
  assert.equal(services, 0);
  const misconfigured = await fixture(t, { env: { BOTTOPIA_MCP_HTTP_TOKEN: 'short' } });
  assert.equal((await post(misconfigured)).status, 503);
});

test('real SDK HTTP client initializes, sees three read-only tools and cannot invoke paid or file tools', async t => {
  const base = await fixture(t, { env: { BOTTOPIA_MCP_HTTP_TOKEN: token, BOTTOPIA_MCP_ALLOW_GENERATION: 'true' } });
  const transport = new StreamableHTTPClientTransport(new URL(base + '/mcp'), { requestInit: { headers: { Authorization: authorization } } });
  const client = new Client({ name: 'boto-http-test', version: '1.0.0' });
  t.after(() => client.close());
  await client.connect(transport);
  assert.equal(client.getServerVersion().name, 'boto-studio');
  const tools = await client.listTools();
  assert.deepEqual(tools.tools.map(x => x.name), ['bottopia_models', 'bottopia_estimate', 'bottopia_connection_status']);
  assert.equal(tools.tools.every(x => x.annotations.readOnlyHint), true);
  const [models, estimate, status] = await Promise.all([
    client.callTool({ name: 'bottopia_models', arguments: {} }),
    client.callTool({ name: 'bottopia_estimate', arguments: { modelId: 'seedream-5-5', prompt: 'Offline HTTP estimate', resolution: '2K' } }),
    client.callTool({ name: 'bottopia_connection_status', arguments: {} }),
  ]);
  assert.equal(models.structuredContent.generationEnabled, false);
  assert.equal(models.structuredContent.localStdioOnly, false);
  assert.equal(models.structuredContent.mode, 'read-only');
  assert.equal(estimate.structuredContent.estimate.amount, .035);
  assert.equal(status.structuredContent.generationEnabled, false);
  assert.equal(status.structuredContent.remoteChecked, false);
  for (const name of ['bottopia_generate', 'bottopia_prepare_generation', 'bottopia_project_create', 'bottopia_job_status']) {
    const result = await client.callTool({ name, arguments: {} });
    assert.equal(result.isError, true);
  }
  const noCloudKey = await client.callTool({ name: 'bottopia_connection_status', arguments: { checkRemote: true } });
  assert.equal(noCloudKey.isError, true);
  assert.equal(noCloudKey.structuredContent.error.code, 'credential_unavailable');
  assert.match(noCloudKey.structuredContent.error.message, /server SUME_API_KEY/);
  assert.doesNotMatch(noCloudKey.structuredContent.error.message, /local|private|file/i);
});

test('explicit free check receives a forced-off environment and allowed Origin is exact', async t => {
  let checks = 0;
  const base = await fixture(t, {
    env: { BOTTOPIA_MCP_HTTP_TOKEN: token, BOTTOPIA_MCP_ALLOW_GENERATION: 'true', BOTTOPIA_MCP_HTTP_ALLOWED_ORIGINS: 'https://allowed.example' },
    serviceFactory: env => {
      assert.equal(env.BOTTOPIA_MCP_ALLOW_GENERATION, 'false');
      return {
        models: () => ({ generationEnabled: false }),
        estimate: () => ({ outputs: 1 }),
        connectionStatus: async ({ checkRemote }) => { if (checkRemote) checks++; return { generationEnabled: false, remoteChecked: checkRemote, balance: { balance: 0 } }; },
      };
    },
  });
  assert.equal((await post(base, initialize, { headers: { ...headers, origin: 'https://allowed.example' } })).status, 200);
  assert.equal((await post(base, initialize, { headers: { ...headers, origin: 'https://allowed.example.attacker.test' } })).status, 403);
  const body = { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'bottopia_connection_status', arguments: { checkRemote: true } } };
  const r = await post(base, body);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).result.structuredContent.remoteChecked, true);
  assert.equal(checks, 1);
});

test('authenticated non-POST, oversized and internal failures do not run tools or disclose raw errors', async t => {
  let services = 0;
  const base = await fixture(t, { env: { BOTTOPIA_MCP_HTTP_TOKEN: token }, serviceFactory: () => { services++; throw Error('DO_NOT_LEAK_RAW_ERROR'); } });
  for (const method of ['GET', 'DELETE', 'OPTIONS', 'PUT']) {
    const r = await fetch(base + '/mcp', { method, headers: { authorization } });
    assert.equal(r.status, 405);
    assert.equal(r.headers.get('allow'), 'POST');
  }
  assert.equal((await post(base, 'x'.repeat(1024 * 1024 + 1))).status, 413);
  assert.equal(services, 0);
  const failed = await post(base);
  assert.equal(failed.status, 500);
  assert.equal((await failed.text()).includes('DO_NOT_LEAK_RAW_ERROR'), false);
});

test('SDK bounds streamed bodies and Vercel pre-parsed bodies; malformed JSON is rejected', async t => {
  const env = { BOTTOPIA_MCP_HTTP_TOKEN: token };
  const base = await fixture(t, { env });
  assert.equal((await fetch(base + '/mcp', { method: 'POST', headers, body: '{' })).status, 400);
  const stream = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(1024 * 1024 + 1)); controller.close(); } });
  assert.equal((await fetch(base + '/mcp', { method: 'POST', headers, body: stream, duplex: 'half' })).status, 413);
  let services = 0;
  const handler = createHttpHandler({ env, serviceFactory: () => { services++; throw Error('NO_TOOL_SERVICE'); } });
  const parsedBase = await fixture(t, {}, (req, res) => {
    req.body = { oversized: 'x'.repeat(1024 * 1024 + 1) };
    return handler(req, res);
  });
  assert.equal((await post(parsedBase)).status, 413);
  assert.equal(services, 0);
});
