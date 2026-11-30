import { creditHandlers } from '../../../../../lib/credits/runtime';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:Request){return creditHandlers().members(request);}
