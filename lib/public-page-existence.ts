import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizeHandle } from './profile-policy.ts';

type ReadDependencies = { configured: boolean; admin: () => Pick<SupabaseClient, 'from'> };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// null means unconfigured/unavailable, never evidence that a public page is missing.
// This small server check adds one read; the existing client API still supplies the DTO.
export async function publicWorkExists(input: string, deps: ReadDependencies): Promise<boolean | null> {
  if (!deps.configured) return null;
  try {
    const { data, error } = await deps.admin().from('works').select('id')
      .eq(uuid.test(input) ? 'id' : 'slug', input).eq('published', true).maybeSingle();
    return error ? null : Boolean(data);
  } catch { return null; }
}

export async function publicCreatorExists(input: string, deps: ReadDependencies): Promise<boolean | null> {
  if (!deps.configured) return null;
  const handle = normalizeHandle(input);
  if (!handle) return false;
  try {
    const { data, error } = await deps.admin().from('profiles').select('role,creator_status')
      .eq('handle', handle).maybeSingle();
    if (error) return null;
    if (!data) return false;
    // Match the public creator API, including suspended privileged profiles.
    return data.creator_status !== 'SUSPENDED'
      && (data.creator_status === 'APPROVED' || data.role === 'FOUNDING_CREATOR' || data.role === 'ADMIN');
  } catch { return null; }
}
