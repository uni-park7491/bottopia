import { couponHandlers } from '../../../../lib/credits/coupon-runtime';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) { return couponHandlers().usage(request); }
export async function POST(request: Request) { return couponHandlers().redeem(request); }
