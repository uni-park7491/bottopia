import { getCurrentUser, getOwnerUser } from '../../../../lib/auth';
import { guardMutation } from '../../../../lib/request-guard';
import { createSettlementHandlers } from '../../../../lib/settlement/server';
import { createAdminClient } from '../../../../lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const handlers = createSettlementHandlers({
  user: getCurrentUser,
  owner: getOwnerUser,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  guard: guardMutation,
  rpc: async (name, args) => await createAdminClient().rpc(name, args),
});

export async function GET(request: Request) { return handlers.get(request); }
export async function POST(request: Request) { return handlers.post(request); }
