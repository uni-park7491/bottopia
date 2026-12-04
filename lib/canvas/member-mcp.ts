import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { z } from 'zod/v4';
import { isCloudId, patchCloudNode, toCloudProject } from './cloud-contract.ts';
import { cloudJson, tokenHash } from './cloud-server.ts';
import { sameSiteMutation } from '../request-policy.ts';
import type { CanvasCredential, CloudOutcome, CloudStore } from './cloud-store.ts';

type Deps = {
  store(): CloudStore;
  guard(request: Request, action: string, limit: number, userId: string): Promise<Response | null>;
  siteUrl?: string;
};
const patchSchema = z.object({
  title: z.string().max(160).optional(), text: z.string().max(32000).optional(),
  x: z.number().finite().min(-1000000).max(1000000).optional(), y: z.number().finite().min(-1000000).max(1000000).optional(),
  modelId: z.enum(['seedream-5-pro', 'seedream-5-5', 'nano-banana-2-1', 'seedance-2-5']).optional(),
  aspectRatio: z.string().max(20).optional(), resolution: z.string().max(20).optional(),
  durationSeconds: z.number().int().min(1).max(120).optional(), generateAudio: z.boolean().optional(), count: z.number().int().min(1).max(4).optional(),
}).strict().refine(value => Object.keys(value).length > 0, 'At least one node field is required.');
const uuid = z.string().uuid();
function toolResult(value: CloudOutcome) {
  // Keep the graph once: duplicating a 4MiB graph in text and structuredContent
  // would exceed the host response limit. Current MCP clients receive the full
  // graph as structuredContent, with a compact human-readable text summary.
  const summary = value.project ? { revision: value.revision, updatedAt: value.updatedAt, message: 'Canvas graph is in structuredContent.project.' } : value;
  return { content: [{ type: 'text' as const, text: JSON.stringify(summary) }], structuredContent: value, ...(value.code ? { isError: true } : {}) };
}

function serverFor(store: CloudStore, credential: CanvasCredential): McpServer {
  const server = new McpServer({ name: 'boto-canvas', version: '1.0.0' }, {
    instructions: 'Edit only the project scoped to this connection. Read before patching and pass its exact revision. Version conflicts require another read and user-intent review; never retry a stale write automatically. These tools do not generate media or spend credits. Local browser assets and job receipts are excluded.',
  });
  function scope(projectId?: string) { return projectId === undefined || projectId === credential.projectId; }
  server.registerTool('boto_canvas_read', {
    description: 'Read the connected member canvas graph and current server revision. Media and generation receipts are excluded.',
    inputSchema: { projectId: uuid.optional() },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, async ({ projectId }) => {
    if (!scope(projectId)) return toolResult({ code: 'not_found' });
    try { return toolResult(await store.read(credential.userId, credential.projectId, credential)); }
    catch { return toolResult({ code: 'cloud_unavailable' }); }
  });
  server.registerTool('boto_canvas_node_patch', {
    description: 'Persist explicit text, layout or generation-setting changes to one existing node with optimistic version checking. No media generation. Read first; preserve the user intent on conflicts.',
    inputSchema: { projectId: uuid.optional(), nodeId: z.string().min(1).max(128), expectedRevision: uuid, patch: patchSchema },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  }, async ({ projectId, nodeId, expectedRevision, patch }) => {
    if (!scope(projectId)) return toolResult({ code: 'not_found' });
    try {
      const current = await store.read(credential.userId, credential.projectId, credential);
      if (current.code) return toolResult(current);
      if (current.revision !== expectedRevision) return toolResult({ code: 'version_conflict', revision: current.revision, updatedAt: current.updatedAt });
      let project;
      try { project = patchCloudNode(toCloudProject(current.project), nodeId, patch); }
      catch { return toolResult({ code: 'invalid_node_patch' }); }
      return toolResult(await store.put(credential.userId, credential.projectId, expectedRevision, project, false, credential));
    } catch { return toolResult({ code: 'cloud_unavailable' }); }
  });
  return server;
}

export function createMemberMcpHandler(deps: Deps) {
  return async function handle(request: Request): Promise<Response> {
    if (!sameSiteMutation(request, deps.siteUrl)) return cloudJson({ code: 'forbidden' }, 403);
    const authorization = request.headers.get('authorization') ?? '';
    const match = /^Bearer (boto_mcp_[A-Za-z0-9_-]{43})$/.exec(authorization);
    if (!match) return unauthorized();
    try {
      const store = deps.store();
      const credential = await store.authenticate(tokenHash(match[1]));
      if (!credential || ![credential.userId, credential.projectId, credential.connectionId, credential.era].every(isCloudId)) return unauthorized();
      const blocked = await deps.guard(request, 'canvas_member_mcp', 600, credential.userId);
      if (blocked) return blocked;
      const server = serverFor(store, credential);
      const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: 256 * 1024 });
      await server.connect(transport);
      const response = await transport.handleRequest(request);
      // Stateless JSON responses are fully produced before handleRequest resolves.
      // Closing here releases protocol resources; no sessions or shared member state.
      await server.close();
      const headers = new Headers(response.headers);
      headers.set('Cache-Control', 'private, no-store');
      headers.set('X-Content-Type-Options', 'nosniff');
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    } catch { return cloudJson({ code: 'cloud_unavailable' }, 503); }
  };
}
function unauthorized() {
  return new Response(JSON.stringify({ code: 'unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', 'WWW-Authenticate': 'Bearer realm="boto-canvas"' } });
}
