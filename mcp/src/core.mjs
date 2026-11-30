import { promises as fs } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { submitSume, pollSume } from '../../lib/canvas/sume-provider.ts';
import { MODELS, getCanvasModel, estimateGenerationCost } from '../../lib/canvas/models.ts';
import { createProject, createNode, connectNodes, parseProject, exportProject } from '../../lib/canvas/graph.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const sha = value => createHash('sha256').update(value).digest('hex');
const object = value => value && typeof value === 'object' && !Array.isArray(value);
export class ToolError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
const fail = (code, message) => { throw new ToolError(code, message); };
const secretMessage = 'Server credential unavailable. Configure SUME_API_KEY or the private local key file; its value is never returned.';

/** Runtime only. No dotenv import, clipboard access, account browsing or public key fields. */
export async function readCredential(env = process.env, keyFile = join(homedir(), '.config/bottopia/sume-key.json')) {
  let key = env.SUME_API_KEY;
  if (!key) {
    try {
      const st = await fs.lstat(keyFile);
      if (!st.isFile() || st.isSymbolicLink() || st.size > 16384 || (process.platform !== 'win32' && (st.mode & 0o077))) throw new Error();
      const parsed = JSON.parse(await fs.readFile(keyFile, 'utf8'));
      key = object(parsed) ? parsed.SUME_API_KEY : undefined;
    } catch { fail('credential_unavailable', secretMessage); }
  }
  if (typeof key !== 'string' || !key.trim() || key.length > 16000 || /[\r\n]/.test(key)) fail('credential_unavailable', secretMessage);
  key = key.trim();
  return { key, owner: sha('bottopia-mcp/sume-owner/v1\0' + key) };
}

export function validateInput(value) {
  if (!object(value)) fail('invalid_input', 'Provide model, prompt and supported settings.');
  const model = getCanvasModel(value.modelId, 'sume');
  if (!model) fail('invalid_input', 'Unsupported Sume model.');
  const prompt = typeof value.prompt === 'string' ? value.prompt.trim() : '';
  const min = model.id === 'seedream-5-5' ? 5 : model.id === 'seedream-5-pro' ? 4 : 1;
  if (prompt.length < min || prompt.length > (model.id === 'nano-banana-2-1' ? 20000 : 5000)) fail('invalid_input', 'Prompt length does not satisfy this model.');
  const resolution = value.resolution ?? (model.kind === 'video' ? '720p' : '2K');
  const aspectRatio = value.aspectRatio ?? '16:9';
  if (!model.resolutions.includes(resolution) || !model.aspectRatios.includes(aspectRatio)) fail('invalid_input', 'Unsupported resolution or aspect ratio.');
  if (value.references !== undefined && !Array.isArray(value.references)) fail('invalid_input', 'References must be an array.');
  const references = (value.references ?? []).map(ref => {
    if (!object(ref) || !['image', 'video', 'audio'].includes(ref.kind)) fail('invalid_input', 'Invalid reference kind.');
    try {
      const u = new URL(ref.url), host = u.hostname.toLowerCase();
      if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443') || isIP(host.replace(/^\[|\]$/g, '')) || !host.includes('.') || host.endsWith('.') || /(^|\.)(localhost|local|internal|test|invalid)$/.test(host) || String(ref.url).length > 12000) throw new Error();
    } catch { fail('invalid_input', 'References require public HTTPS URLs, not local file paths.'); }
    if (ref.kind !== 'image' && (!Number.isFinite(ref.durationSeconds) || ref.durationSeconds < 2 || ref.durationSeconds > 30)) fail('invalid_input', 'Video/audio references require 2–30 seconds each.');
    if (ref.kind === 'audio' && !['audio/mpeg', 'audio/wav', 'audio/x-wav'].includes(ref.mime)) fail('invalid_input', 'Sume audio references require MP3/WAV MIME metadata.');
    return { kind: ref.kind, url: ref.url, ...(ref.durationSeconds !== undefined ? { durationSeconds: ref.durationSeconds } : {}), ...(ref.mime !== undefined ? { mime: ref.mime } : {}) };
  });
  const durationSeconds = value.durationSeconds ?? 5, generateAudio = value.generateAudio ?? false;
  if (!Number.isInteger(durationSeconds) || durationSeconds < 4 || durationSeconds > 30 || typeof generateAudio !== 'boolean') fail('invalid_input', 'Duration must be an integer 4–30; generateAudio must be boolean.');
  const input = { modelId: model.id, prompt, resolution, aspectRatio, durationSeconds, generateAudio, references };
  try { estimateGenerationCost({ ...input, providerId: 'sume' }); }
  catch { fail('invalid_input', 'Model reference counts or durations are unsupported.'); }
  return input;
}

async function privateDir(path) {
  await fs.mkdir(path, { recursive: true, mode: 0o700 });
  const st = await fs.lstat(path);
  if (!st.isDirectory() || st.isSymbolicLink()) fail('local_store_error', 'Private local storage directory is unavailable.');
  if (process.platform !== 'win32') await fs.chmod(path, 0o700);
}
async function writeJson(path, value) {
  const temp = path + '.' + randomUUID() + '.tmp';
  try {
    const h = await fs.open(temp, 'wx', 0o600);
    try { await h.writeFile(JSON.stringify(value, null, 2) + '\n'); await h.sync(); } finally { await h.close(); }
    await fs.rename(temp, path);
  } finally { await fs.unlink(temp).catch(() => {}); }
}
async function readJson(path, max = 4 * 1024 * 1024) {
  const st = await fs.lstat(path);
  if (!st.isFile() || st.isSymbolicLink() || st.size > max) fail('local_store_error', 'Local record is not a supported file.');
  return JSON.parse(await fs.readFile(path, 'utf8'));
}
const providerFailure = code => ({ code: ['provider_timeout', 'provider_network', 'provider_rejected', 'provider_idempotency_conflict'].includes(code) ? code : 'provider_error', message: 'Provider request could not be confirmed. No POST was retried. Review the provider history before preparing any new operation.' });

export function createService({ env = process.env, dataDir = join(homedir(), '.local/share/bottopia-mcp'), credential = () => readCredential(env), fetcher = fetch, now = () => Date.now() } = {}) {
  const generationEnabled = () => env.BOTTOPIA_MCP_ALLOW_GENERATION === 'true';
  const root = env.BOTTOPIA_MCP_DATA_DIR || dataDir;
  const operations = join(root, 'operations'), projects = join(root, 'projects');
  const init = async () => { await privateDir(root); await privateDir(operations); await privateDir(projects); };
  const credentials = async () => {
    try { return await credential(); } catch { fail('credential_unavailable', secretMessage); }
  };
  const operationPath = id => {
    if (typeof id !== 'string' || !UUID.test(id)) fail('invalid_receipt', 'Unsupported local receipt.');
    return join(operations, id + '.json');
  };
  const receiptId = (token, prefix) => {
    if (typeof token !== 'string' || !token.startsWith(prefix)) fail('invalid_receipt', 'Unsupported local receipt.');
    const id = token.slice(prefix.length); operationPath(id); return id;
  };
  async function ownedOperation(id, auth) {
    let record;
    try { record = await readJson(operationPath(id)); } catch { fail('unknown_receipt', 'Local job receipt was not found.'); }
    if (!object(record) || record.operationId !== id || record.owner !== auth.owner) fail('receipt_owner_mismatch', 'This receipt does not belong to the currently configured credential.');
    return record;
  }
  function publicJob(record) {
    return { receipt: 'job_' + record.operationId, operationId: record.operationId, state: record.state, ...(record.pollAfterSeconds ? { pollAfterSeconds: record.pollAfterSeconds } : {}), ...(record.result ? { result: record.result } : {}), ...(record.failure ? { failure: record.failure } : {}) };
  }
  async function withLock(id, action) {
    await init();
    const path = operationPath(id) + '.lock';
    let h;
    try { h = await fs.open(path, 'wx', 0o600); }
    catch { fail('operation_busy', 'Operation is in progress or requires manual recovery. It was not submitted again.'); }
    try { return await action(); } finally { await h.close(); await fs.unlink(path).catch(() => {}); }
  }
  return {
    models() {
      return { provider: 'sume', generationEnabled: generationEnabled(), models: MODELS.map(m => getCanvasModel(m.id, 'sume')), localStdioOnly: true, pricingNote: 'Published account-independent estimates, not guaranteed final charges.' };
    },
    estimate(input) {
      const clean = validateInput(input);
      return { modelId: clean.modelId, provider: 'sume', estimate: estimateGenerationCost({ ...clean, providerId: 'sume' }), outputs: 1 };
    },
    async connectionStatus({ checkRemote = false } = {}) {
      const local = { provider: 'sume', generationEnabled: generationEnabled(), remoteChecked: false };
      if (!checkRemote) return local;
      const auth = await credentials();
      async function get(path) {
        const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
        try {
          const response = await fetcher('https://api.sume.com' + path, { method: 'GET', headers: { Authorization: 'Bearer ' + auth.key, Accept: 'application/json' }, redirect: 'error', signal: controller.signal });
          if (!response.ok) throw new Error();
          const reader = response.body?.getReader();
          if (!reader) throw new Error();
          const chunks = []; let size = 0;
          try {
            for (;;) {
              const { value, done } = await reader.read();
              if (done) break;
              size += value.length;
              if (size > 65536) { await reader.cancel(); throw new Error(); }
              chunks.push(value);
            }
          } finally { reader.releaseLock(); }
          const bytes = new Uint8Array(size); let offset = 0;
          for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
          const envelope = JSON.parse(new TextDecoder().decode(bytes));
          if (!object(envelope.data)) throw new Error();
          return envelope.data;
        } catch { fail('connection_unverified', 'Sume connection check failed; credentials and provider response were not disclosed.'); }
        finally { clearTimeout(timer); }
      }
      const [balance, concurrency] = await Promise.all([get('/v1/open/balance'), get('/v1/open/concurrency')]);
      const numbers = {};
      for (const k of ['balance', 'usage_this_month']) if (typeof balance[k] === 'number' && Number.isFinite(balance[k]) && balance[k] >= 0) numbers[k] = balance[k];
      const limits = {};
      for (const k of ['limit', 'running', 'queued', 'available']) if (Number.isInteger(concurrency[k]) && concurrency[k] >= 0) limits[k] = concurrency[k];
      return { ...local, remoteChecked: true, balance: { ...numbers, currency: balance.currency === 'USD' ? 'USD' : 'unverified', autoTopupEnabled: balance.auto_topup_setting === null ? false : typeof balance.auto_topup_setting?.is_enabled === 'boolean' ? balance.auto_topup_setting.is_enabled : null }, concurrency: limits };
    },
    async prepare(input, operationId = randomUUID()) {
      const request = validateInput(input), auth = await credentials();
      if (JSON.stringify(request).includes(auth.key)) fail('invalid_input', 'Do not include credentials in prompts or media references.');
      return withLock(operationId, async () => {
        let existing;
        try { existing = await readJson(operationPath(operationId)); } catch (error) { if (error.code !== 'ENOENT') throw error; }
        const digest = sha(JSON.stringify(request));
        if (existing && (existing.owner !== auth.owner || existing.digest !== digest)) fail('operation_conflict', 'Operation ID already binds a different owner or request.');
        const record = existing ?? { operationId, owner: auth.owner, digest, request, state: 'prepared', createdAt: new Date(now()).toISOString(), expiresAt: now() + 86400000, estimate: estimateGenerationCost({ ...request, providerId: 'sume' }) };
        if (!existing) await writeJson(operationPath(operationId), record);
        return { preparationId: 'prep_' + operationId, operationId, generationEnabled: generationEnabled(), canSubmit: generationEnabled() && record.estimate.amount !== null && record.state === 'prepared', estimate: record.estimate, state: record.state, expiresAt: new Date(record.expiresAt).toISOString(), note: 'Preparation makes no provider call. Generation requires a separately enabled server and explicit confirm=true; unknown-price requests stay blocked.' };
      });
    },
    async generate({ preparationId, confirm = false }) {
      if (!generationEnabled()) fail('generation_disabled', 'Paid generation is OFF. The local operator must explicitly enable BOTTOPIA_MCP_ALLOW_GENERATION=true.');
      if (confirm !== true) fail('confirmation_required', 'Explicit confirm=true is required for this prepared paid request.');
      const id = receiptId(preparationId, 'prep_'), auth = await credentials();
      return withLock(id, async () => {
        const record = await ownedOperation(id, auth);
        if (record.state !== 'prepared') return publicJob(record);
        if (record.expiresAt < now()) fail('preparation_expired', 'Preparation expired. Prepare a new reviewed operation.');
        if (record.estimate.amount === null) fail('price_unverified', 'This request has no verified estimate and remains blocked.');
        record.state = 'submitting'; record.submittedAt = new Date(now()).toISOString();
        await writeJson(operationPath(id), record); // Durable intent BEFORE the one and only POST.
        try {
          const accepted = await submitSume({ ...record.request, operationId: id }, auth.key, fetcher);
          record.taskId = accepted.taskId; record.pollAfterSeconds = accepted.pollAfterSeconds; record.state = 'queued';
        } catch (error) { record.state = 'unknown'; record.failure = providerFailure(error?.code); }
        await writeJson(operationPath(id), record);
        return publicJob(record);
      });
    },
    async jobStatus({ receipt }) {
      const id = receiptId(receipt, 'job_'), auth = await credentials();
      return withLock(id, async () => {
        const record = await ownedOperation(id, auth);
        if (!record.taskId || record.state === 'failed') return publicJob(record);
        try {
          const result = await pollSume(record.taskId, auth.key, record.request.modelId, fetcher);
          record.state = result.state; record.result = result; record.pollAfterSeconds = result.pollAfterSeconds;
          delete record.failure;
          await writeJson(operationPath(id), record);
        } catch (error) { return { ...publicJob(record), statusCheck: 'unverified', failure: providerFailure(error?.code) }; }
        return publicJob(record);
      });
    },
    async projectCreate({ title = 'MCP 캔버스', nodes = [], connections = [] } = {}) {
      await init();
      if (typeof title !== 'string' || !title.trim() || title.length > 160 || !Array.isArray(nodes) || nodes.length > 100 || !Array.isArray(connections) || connections.length > 300) fail('invalid_project', 'Unsupported project title or graph size.');
      let project = createProject(title);
      project.nodes = nodes.map((n, i) => {
        if (!object(n) || !['text', 'script', 'image', 'video', 'audio'].includes(n.kind)) fail('invalid_project', 'Unsupported node kind.');
        const node = createNode(n.kind, n.x ?? i * 440, n.y ?? 80);
        for (const field of ['title', 'text', 'modelId', 'resolution', 'aspectRatio', 'durationSeconds', 'generateAudio']) if (n[field] !== undefined) node[field] = n[field];
        return node;
      });
      for (const link of connections) {
        if (!Number.isInteger(link.source) || !Number.isInteger(link.target) || !project.nodes[link.source] || !project.nodes[link.target]) fail('invalid_project', 'Connections use valid zero-based node indexes.');
        project = connectNodes(project, project.nodes[link.source].id, project.nodes[link.target].id);
      }
      project = parseProject(JSON.stringify(project));
      await writeJson(join(projects, project.id + '.bottopia.json'), project);
      return { projectId: project.id, title: project.title, nodes: project.nodes.length, workflow: 'Export this file, then choose 작업 파일 가져오기 in the browser Canvas. Local files are not live IndexedDB sync.' };
    },
    async projectList() {
      await init();
      const rows = [];
      for (const name of (await fs.readdir(projects)).filter(n => /^[0-9a-f-]{36}\.bottopia\.json$/i.test(n)).slice(0,1000)) {
        try { const p = parseProject(JSON.stringify(await readJson(join(projects, name)))); rows.push({ projectId: p.id, title: p.title, updatedAt: p.updatedAt, nodes: p.nodes.length }); } catch { /* Skip unsupported local files; never expose raw errors. */ }
      }
      return { projects: rows.sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)), liveBrowserSync: false };
    },
    async projectRead({ projectId }) {
      if (!UUID.test(projectId ?? '')) fail('invalid_project', 'Unsupported project ID.');
      try { return { project: parseProject(JSON.stringify(await readJson(join(projects, projectId + '.bottopia.json')))), liveBrowserSync: false }; }
      catch { fail('unknown_project', 'Local project file was not found or is invalid.'); }
    },
    async projectExport({ projectId }) {
      const { project } = await this.projectRead({ projectId });
      const path = join(projects, projectId + '.bottopia.json');
      return { path, json: exportProject(project), format: 'bottopia-canvas-v1', liveBrowserSync: false, mediaEmbedded: false, instructions: 'In BOTTOPIA Canvas, open 작업 메뉴 → 작업 파일 가져오기 and select this .json file. The browser imports a separate new project; media files and local browser jobs are not synchronized.' };
    },
  };
}

export function safeError(error) {
  if (error instanceof ToolError) return { code: error.code, message: error.message };
  return { code: 'operation_failed', message: 'Operation failed. No credential, file contents or upstream error details were disclosed.' };
}
