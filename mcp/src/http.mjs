import { createHash, timingSafeEqual } from 'node:crypto';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createMcpServer } from './server.mjs';
import { createService, readCredential, ToolError } from './core.mjs';

const TOKEN = /^[A-Za-z0-9_-]{32,256}$/;
const MAX_BODY = 1024 * 1024;
const digest = value => createHash('sha256').update(value).digest();
const header = (req, name) => typeof req.headers?.[name] === 'string' ? req.headers[name] : undefined;

function json(req, res, status, value) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(req.method === 'HEAD' ? undefined : JSON.stringify(value));
}

function originAllowed(origin, configured) {
  if (origin === undefined) return true; // Native MCP clients do not send Origin.
  try {
    const url = new URL(origin);
    if (url.protocol !== 'https:' || url.origin !== origin) return false;
  } catch { return false; }
  return String(configured ?? '').split(',').map(value => value.trim()).filter(Boolean).includes(origin);
}

function readonlyService(env) {
  const remoteEnv = { ...env, BOTTOPIA_MCP_ALLOW_GENERATION: 'false' };
  const service = createService({
    env: remoteEnv,
    credential: async () => {
      // Cloud connections use the server env only, never a local credential file.
      if (!remoteEnv.SUME_API_KEY) throw new ToolError('credential_unavailable', 'Configure the server SUME_API_KEY.');
      return readCredential(remoteEnv);
    },
  });
  return {
    models: () => ({ ...service.models(), localStdioOnly: false, transport: 'streamable-http', mode: 'read-only', remotePersistence: false }),
    estimate: input => service.estimate(input),
    connectionStatus: async input => {
      try { return await service.connectionStatus(input); }
      catch (error) {
        if (error instanceof ToolError && error.code === 'credential_unavailable') {
          throw new ToolError('credential_unavailable', 'Configure the server SUME_API_KEY.');
        }
        throw error;
      }
    },
  };
}

/** Owner-only stateless HTTP. No durable files, project tools or paid tools exist here. */
export function createHttpHandler({ env = process.env, serviceFactory = readonlyService } = {}) {
  return async function handleRequest(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if ((req.headers?.origin !== undefined && typeof req.headers.origin !== 'string') || !originAllowed(header(req, 'origin'), env.BOTTOPIA_MCP_HTTP_ALLOWED_ORIGINS)) {
      return json(req, res, 403, { error: 'origin_not_allowed' });
    }
    let pathname;
    try { pathname = new URL(req.url, 'https://boto-studio.invalid').pathname; }
    catch { return json(req, res, 400, { error: 'invalid_request' }); }
    if (pathname === '/' && ['GET', 'HEAD'].includes(req.method)) {
      return json(req, res, 200, {
        name: 'boto-studio', title: 'Boto Studio', transport: 'streamable-http', endpoint: '/mcp',
        mode: 'read-only', generationEnabled: false, authentication: 'Bearer token required for /mcp',
        note: 'This status page is not an MCP connection. Configure the /mcp endpoint and its separate owner token in a compatible client.',
      });
    }
    if (pathname !== '/mcp') return json(req, res, 404, { error: 'not_found' });
    const token = env.BOTTOPIA_MCP_HTTP_TOKEN;
    if (typeof token !== 'string' || !TOKEN.test(token)) return json(req, res, 503, { error: 'remote_not_configured' });
    const supplied = header(req, 'authorization')?.match(/^Bearer ([A-Za-z0-9_-]{32,256})$/)?.[1];
    if (!supplied || !timingSafeEqual(digest(token), digest(supplied))) {
      res.setHeader('WWW-Authenticate', 'Bearer realm="boto-studio"');
      return json(req, res, 401, { error: 'unauthorized' });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return json(req, res, 405, { error: 'method_not_allowed' });
    }
    const length = header(req, 'content-length');
    if (length !== undefined && (!/^\d+$/.test(length) || Number(length) > MAX_BODY)) {
      return json(req, res, 413, { error: 'request_too_large' });
    }
    let parsedBody;
    try {
      parsedBody = req.body; // Optional Vercel helper; native IncomingMessage is undefined.
      if (parsedBody !== undefined && Buffer.byteLength(JSON.stringify(parsedBody)) > MAX_BODY) {
        return json(req, res, 413, { error: 'request_too_large' });
      }
    } catch { return json(req, res, 400, { error: 'invalid_request' }); }
    let server;
    try {
      // A fresh transport per request avoids in-memory session affinity on Vercel.
      server = createMcpServer(serviceFactory({ ...env, BOTTOPIA_MCP_ALLOW_GENERATION: 'false' }), { remoteReadOnly: true });
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: MAX_BODY });
      await server.connect(transport);
      await transport.handleRequest(req, res, parsedBody);
    } catch {
      if (!res.headersSent) json(req, res, 500, { error: 'request_failed' });
      else if (!res.writableEnded) res.end();
    } finally {
      try { await server?.close(); } catch { /* No raw SDK or credential errors in logs. */ }
    }
  };
}

export default createHttpHandler();
