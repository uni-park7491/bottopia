import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod/v4';
import { pathToFileURL } from 'node:url';
import { createService, safeError } from './core.mjs';

const modelId = z.enum(['seedream-5-pro', 'seedream-5-5', 'nano-banana-2-1', 'seedance-2-5']);
const reference = z.object({ kind: z.enum(['image','video','audio']), url: z.string().max(12000), durationSeconds: z.number().optional(), mime: z.string().max(120).optional() });
const generationInput = {
  modelId, prompt: z.string().min(1).max(20000), resolution: z.string().max(20).optional(), aspectRatio: z.string().max(20).optional(),
  durationSeconds: z.number().int().min(4).max(30).optional(), generateAudio: z.boolean().optional(), references: z.array(reference).max(50).optional(),
};
const readonly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

export function createMcpServer(service = createService(), { remoteReadOnly = false } = {}) {
  const instructions = remoteReadOnly
    ? 'Authenticated read-only Boto Studio over Streamable HTTP. Only models, offline estimates and an explicit free Sume connection check are available. Paid generation and project/job storage are unavailable on this remote server. No live browser Canvas synchronization. Never ask for or print API keys in tool arguments.'
    : 'Local BOTTOPIA project files and Sume tools. Paid generation is OFF unless the local operator explicitly enables it. Always prepare and review the price first. Never ask for or print API keys in tool arguments. No live browser Canvas synchronization. This stdio connection uses private local files; the separate HTTP connection has only three read-only tools.';
  const server = new McpServer({ name: 'boto-studio', title: 'Boto Studio', version: '0.1.0' }, { instructions });
  const register = (name, config, action) => server.registerTool(name, config, async args => {
    try {
      const result = await action(args);
      return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result };
    } catch (error) {
      const result = { error: safeError(error) };
      return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result, isError: true };
    }
  });
  register('bottopia_models', { title: 'BOTTOPIA models', description: 'List exact Sume-backed model IDs, supported settings and published price notes. No credential or network access.', inputSchema: {}, annotations: readonly }, () => service.models());
  register('bottopia_estimate', { title: 'Estimate generation', description: 'Offline one-output Sume cost estimate. References need public HTTPS URLs and duration/MIME metadata. A null amount means pricing is unverified and submission stays blocked.', inputSchema: generationInput, annotations: readonly }, args => service.estimate(args));
  register('bottopia_connection_status', { title: 'Connection status', description: 'Server generation gate by default. Explicit checkRemote=true performs only two authenticated FREE GETs for balance/concurrency, returning numeric fields and auto-top-up status; never the key or account IDs.', inputSchema: { checkRemote: z.boolean().default(false) }, annotations: { ...readonly, openWorldHint: true } }, args => service.connectionStatus(args));
  if (remoteReadOnly) return server;
  register('bottopia_prepare_generation', { title: 'Prepare a generation', description: 'Validate and durably prepare one request without contacting Sume. Reuse operationId to recover the same intent. This is not a paid submission. Unknown-price requests cannot generate.', inputSchema: { ...generationInput, operationId: z.string().uuid().optional() }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false } }, ({ operationId, ...input }) => service.prepare(input, operationId));
  register('bottopia_generate', { title: 'Submit prepared paid generation', description: 'PAID: submit the exact prepared operation once, only when BOTTOPIA_MCP_ALLOW_GENERATION=true and confirm=true. Default is OFF. Never automatically retry a POST or replace its operationId after uncertainty. Returns only a local opaque receipt, not provider task IDs.', inputSchema: { preparationId: z.string().max(50), confirm: z.boolean().default(false) }, annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true } }, args => service.generate(args));
  register('bottopia_job_status', { title: 'Read generation result', description: 'Check a local opaque receipt using the currently configured matching Sume credential. Fixed GET paths only, no new generation. Uncertain submissions without provider IDs stay unknown.', inputSchema: { receipt: z.string().max(50) }, annotations: { ...readonly, openWorldHint: true } }, args => service.jobStatus(args));
  register('bottopia_project_create', { title: 'Create portable Canvas project', description: 'Create a local graph-only project file, without generating media. Connections use zero-based node indexes. Import the exported file through Canvas 작업 파일 가져오기; browser IndexedDB is not live-synchronized.', inputSchema: {
    title: z.string().min(1).max(160).optional(),
    nodes: z.array(z.object({ kind: z.enum(['text','script','image','video','audio']), title: z.string().max(160).optional(), text: z.string().max(32000).optional(), x: z.number().optional(), y: z.number().optional(), modelId: modelId.optional(), resolution: z.string().max(20).optional(), aspectRatio: z.string().max(20).optional(), durationSeconds: z.number().optional(), generateAudio: z.boolean().optional() })).max(100).optional(),
    connections: z.array(z.object({ source: z.number().int().min(0), target: z.number().int().min(0) })).max(300).optional(),
  }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false } }, args => service.projectCreate(args));
  register('bottopia_project_list', { title: 'List local project files', description: 'List projects made in this MCP local data directory. Does not inspect browser IndexedDB.', inputSchema: {}, annotations: readonly }, () => service.projectList());
  register('bottopia_project_read', { title: 'Read local project', description: 'Read a portable local graph by project UUID. No arbitrary path access.', inputSchema: { projectId: z.string().uuid() }, annotations: readonly }, args => service.projectRead(args));
  register('bottopia_project_export', { title: 'Export project for browser import', description: 'Return the local .bottopia.json path and portable graph JSON. Media bytes and runtime job receipts are not embedded. Import through the browser file picker; this creates a separate Canvas project.', inputSchema: { projectId: z.string().uuid() }, annotations: readonly }, args => service.projectExport(args));
  return server;
}

// Vercel imports this file as a Node HTTP function. CLI execution below stays stdio.
export default async function httpHandler(req, res) {
  const { default: handleRequest } = await import('./http.mjs');
  return handleRequest(req, res);
}

if (process.env.VERCEL !== '1' && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createMcpServer();
  try { await server.connect(new StdioServerTransport()); }
  catch { process.stderr.write('BOTTOPIA MCP could not start. No credential details were logged.\n'); process.exitCode = 1; }
}
