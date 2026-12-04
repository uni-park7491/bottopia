import { cloudHandlers } from '../../../../../lib/canvas/cloud-runtime';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) { return cloudHandlers().revoke(request, (await context.params).id); }
