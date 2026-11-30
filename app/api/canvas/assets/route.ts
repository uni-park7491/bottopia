import { getCurrentUser } from '../../../../lib/auth';
import { guardMutation } from '../../../../lib/request-guard';
import { createAdminClient } from '../../../../lib/supabase/admin';
import { createCanvasHandlers } from '../../../../lib/canvas/server';
import { creditStore } from '../../../../lib/credits/runtime';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function handlers() {
  const credits = creditStore();
  return createCanvasHandlers({
    env: process.env, currentUser: getCurrentUser, guard: guardMutation, billing: credits.billing, wallet: credits.readWallet,
    storage: () => createAdminClient().storage.from('works'),
  });
}

export async function POST(request: Request) { return handlers().createAsset(request); }

export async function DELETE(request: Request) { return handlers().deleteAssets(request); }
