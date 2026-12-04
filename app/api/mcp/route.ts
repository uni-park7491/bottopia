import { createMemberMcpHandler } from '../../../lib/canvas/member-mcp';
import { cloudStore } from '../../../lib/canvas/cloud-runtime';
import { guardMutation } from '../../../lib/request-guard';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const handler = createMemberMcpHandler({ store: cloudStore, guard: guardMutation, siteUrl: process.env.NEXT_PUBLIC_SITE_URL });
export const POST = handler;
export const GET = handler;
export const DELETE = handler;
