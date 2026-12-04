import { createHash, randomBytes } from 'node:crypto';
import { CLOUD_PROJECT_BYTES, isCloudId, toCloudProject } from './cloud-contract.ts';
import { readJsonObject, sameSiteMutation } from '../request-policy.ts';
import type { CloudOutcome, CloudStore } from './cloud-store.ts';

export const cloudJson = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
export function outcomeStatus(value: CloudOutcome): number {
  return ({ not_found: 404, project_deleted: 410, version_conflict: 409, invalid_connection: 401, invalid_project: 400, invalid_restore: 400, connection_limit: 409 } as Record<string, number>)[String(value.code)] ?? (value.code ? 503 : 200);
}
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
export type CloudDeps = {
  currentUser(): Promise<{ id: string } | null>;
  store(): CloudStore;
  guard(request: Request, action: string, limit: number, userId: string): Promise<Response | null>;
  siteUrl?: string;
};
export function createCloudHandlers(deps: CloudDeps) {
  async function run(request: Request, mutation: boolean, action: (userId: string, store: CloudStore) => Promise<Response>, limit = 1200) {
    try {
      if (mutation && !sameSiteMutation(request, deps.siteUrl)) return cloudJson({ code: 'forbidden' }, 403);
      const user = await deps.currentUser();
      if (!user) return cloudJson({ code: 'unauthorized' }, 401);
      if (mutation) { const blocked = await deps.guard(request, 'canvas_cloud_' + limit, limit, user.id); if (blocked) return blocked; }
      return await action(user.id, deps.store());
    } catch { return cloudJson({ code: 'cloud_unavailable' }, 503); }
  }
  const outcome = (result: CloudOutcome) => cloudJson(result, outcomeStatus(result));
  return {
    list: (request: Request) => run(request, false, async (user, store) => cloudJson({ projects: await store.list(user) })),
    read: (request: Request, id: string) => run(request, false, async (user, store) => isCloudId(id) ? outcome(await store.read(user, id)) : cloudJson({ code: 'not_found' }, 404)),
    put: (request: Request, id: string) => run(request, true, async (user, store) => {
      if (!isCloudId(id)) return cloudJson({ code: 'not_found' }, 404);
      const body = await readJsonObject(request, CLOUD_PROJECT_BYTES + 4096);
      if (!body || Object.keys(body).some(key => !['project', 'expectedRevision', 'restore'].includes(key)) || !Object.hasOwn(body, 'expectedRevision') || (body.expectedRevision !== null && !isCloudId(body.expectedRevision)) || (body.restore !== undefined && body.restore !== true)) return cloudJson({ code: 'invalid_request' }, 400);
      let project;
      try { project = toCloudProject(body.project); } catch { return cloudJson({ code: 'invalid_project' }, 400); }
      if (project.id !== id) return cloudJson({ code: 'invalid_project' }, 400);
      return outcome(await store.put(user, id, body.expectedRevision as string | null, project, body.restore === true));
    }),
    delete: (request: Request, id: string) => run(request, true, async (user, store) => {
      if (!isCloudId(id)) return cloudJson({ code: 'not_found' }, 404);
      const body = await readJsonObject(request, 1024);
      if (!body || Object.keys(body).some(key => key !== 'expectedRevision') || !isCloudId(body.expectedRevision)) return cloudJson({ code: 'invalid_request' }, 400);
      return outcome(await store.delete(user, id, body.expectedRevision));
    }),
    connections: (request: Request) => run(request, false, async (user, store) => {
      const projectId = new URL(request.url).searchParams.get('projectId') ?? undefined;
      if (projectId !== undefined && !isCloudId(projectId)) return cloudJson({ code: 'invalid_request' }, 400);
      return cloudJson({ connections: await store.connections(user, projectId) });
    }),
    issue: (request: Request) => run(request, true, async (user, store) => {
      const body = await readJsonObject(request, 1024);
      if (!body || Object.keys(body).some(key => !['projectId', 'label'].includes(key)) || !isCloudId(body.projectId) || typeof body.label !== 'string' || !body.label.trim() || body.label.trim().length > 80) return cloudJson({ code: 'invalid_request' }, 400);
      const token = 'boto_mcp_' + randomBytes(32).toString('base64url');
      const connection = await store.issue(user, body.projectId, tokenHash(token), body.label.trim());
      if (connection.code) return outcome(connection);
      const endpoint = new URL('/api/mcp', deps.siteUrl || request.url).href;
      return cloudJson({ connection, token, endpoint }, 201);
    }, 30),
    revoke: (request: Request, id: string) => run(request, true, async (user, store) => isCloudId(id) ? outcome(await store.revoke(user, id)) : cloudJson({ code: 'not_found' }, 404), 60),
  };
}
