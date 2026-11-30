import { creditHandlers } from '../../../../../lib/credits/runtime';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(request:Request){return creditHandlers().grant(request);}
