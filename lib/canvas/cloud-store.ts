import type { SupabaseClient } from '@supabase/supabase-js';
import type { CanvasProject } from './types.ts';
import type { CloudProjectSummary } from './cloud-contract.ts';

export type CanvasCredential = { userId: string; projectId: string; connectionId: string; era: string };
export type CloudOutcome = Record<string, unknown>;
export type CanvasConnection = { id: string; projectId: string; label: string; createdAt: string; expiresAt: string; revokedAt: string | null };
export interface CloudStore {
  list(userId: string): Promise<CloudProjectSummary[]>;
  read(userId: string, id: string, credential?: CanvasCredential): Promise<CloudOutcome>;
  put(userId: string, id: string, expected: string | null, project: CanvasProject, restore?: boolean, credential?: CanvasCredential): Promise<CloudOutcome>;
  delete(userId: string, id: string, expected: string): Promise<CloudOutcome>;
  connections(userId: string, projectId?: string): Promise<CanvasConnection[]>;
  issue(userId: string, projectId: string, hash: string, label: string): Promise<CloudOutcome>;
  revoke(userId: string, id: string): Promise<CloudOutcome>;
  authenticate(hash: string): Promise<CanvasCredential | null>;
}

/** Only the authenticated server supplies user IDs. The service client never reaches browsers. */
export function createCloudStore(client: SupabaseClient): CloudStore {
  async function rpc(name: string, args: Record<string, unknown>): Promise<CloudOutcome> {
    const { data, error } = await client.rpc(name, args);
    if (error || !data || typeof data !== 'object' || Array.isArray(data)) throw new Error('cloud_unavailable');
    return data as CloudOutcome;
  }
  return {
    async list(userId) {
      const { data, error } = await client.from('boto_canvas_projects').select('id,title,revision,updated_at').eq('user_id', userId).is('deleted_at', null).order('updated_at', { ascending: false }).limit(200);
      if (error) throw new Error('cloud_unavailable');
      return (data ?? []).map(p => ({ id: p.id, title: p.title, revision: p.revision, updatedAt: p.updated_at }));
    },
    read: (userId, id, credential) => rpc('boto_canvas_read', { p_user: userId, p_id: id, p_era: credential?.era ?? null, p_connection: credential?.connectionId ?? null }),
    put: (userId, id, expected, project, restore = false, credential) => rpc('boto_canvas_put', { p_user: userId, p_id: id, p_expected: expected, p_graph: project, p_restore: restore, p_era: credential?.era ?? null, p_connection: credential?.connectionId ?? null }),
    delete: (userId, id, expected) => rpc('boto_canvas_delete', { p_user: userId, p_id: id, p_expected: expected }),
    async connections(userId, projectId) {
      let query = client.from('boto_canvas_mcp_connections').select('id,project_id,label,created_at,expires_at,revoked_at').eq('user_id', userId).is('revoked_at', null).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(200);
      if (projectId) query = query.eq('project_id', projectId);
      const { data, error } = await query;
      if (error) throw new Error('cloud_unavailable');
      return (data ?? []).map(c => ({ id: c.id, projectId: c.project_id, label: c.label, createdAt: c.created_at, expiresAt: c.expires_at, revokedAt: c.revoked_at }));
    },
    issue: (userId, projectId, hash, label) => rpc('boto_canvas_connection_issue', { p_user: userId, p_project: projectId, p_hash: hash, p_label: label }),
    revoke: (userId, id) => rpc('boto_canvas_connection_revoke', { p_user: userId, p_id: id }),
    async authenticate(hash) {
      const { data, error } = await client.rpc('boto_canvas_connection_auth', { p_hash: hash });
      if (error) throw new Error('cloud_unavailable');
      if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
      const c = data as Record<string, unknown>;
      if (['userId', 'projectId', 'connectionId', 'era'].some(key => typeof c[key] !== 'string')) return null;
      return c as CanvasCredential;
    },
  };
}
