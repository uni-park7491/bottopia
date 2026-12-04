import { cloudHandlers } from '../../../../../lib/canvas/cloud-runtime';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) { return cloudHandlers().read(request, (await context.params).id); }
export async function PUT(request: Request, context: Context) { return cloudHandlers().put(request, (await context.params).id); }
export async function DELETE(request: Request, context: Context) { return cloudHandlers().delete(request, (await context.params).id); }
