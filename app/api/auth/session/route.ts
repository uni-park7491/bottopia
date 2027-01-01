import { getCurrentUser } from '../../../../lib/auth';
import { isSiteOwner } from '../../../../lib/auth-policy';
import { isSupabaseConfigured } from '../../../../lib/supabase/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  const owner = isSiteOwner(user, process.env.SITE_OWNER_USER_ID, process.env.SITE_OWNER_EMAIL);
  return Response.json({
    user: user ? { id: user.id, owner } : null,
    configured: isSupabaseConfigured,
  }, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } });
}
