import { getCurrentUser, getOwnerUser } from '../../../../lib/auth';
import { guardMutation } from '../../../../lib/request-guard';
import { createAdminClient } from '../../../../lib/supabase/admin';
import { createAgentBudget } from '../../../../lib/credits/agent-budget';
import { createCanvasAgentHandlers } from '../../../../lib/canvas/agent-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function handlers() {
  // DB budget reservation must succeed before a paid Claude request is sent.
  return createCanvasAgentHandlers({ env: process.env, owner: getOwnerUser, currentUser: getCurrentUser, guard: guardMutation, budget: createAgentBudget(createAdminClient) });
}
export async function GET(request: Request) { return handlers().status(request); }
export async function POST(request: Request) { return handlers().chat(request); }
