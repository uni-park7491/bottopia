import { cloudHandlers } from '../../../../lib/canvas/cloud-runtime';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) { return cloudHandlers().connections(request); }
export async function POST(request: Request) { return cloudHandlers().issue(request); }
