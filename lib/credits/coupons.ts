import { createHash, createHmac } from 'node:crypto';
import { readJsonObject, sameSiteMutation } from '../request-policy.ts';
import { CreditError } from './types.ts';

type User = { id: string };
type Dependencies = {
  user(): Promise<User | null>;
  owner(): Promise<User | null>;
  siteUrl?: string;
  secret?: string;
  guard(request: Request, action: string, limit: number, userId: string): Promise<Response | null>;
  rpc(fn: string, args: Record<string, unknown>): Promise<unknown>;
  list(actor: string, offset: number, count: number): Promise<unknown[]>;
};

const hourlyLimits = { issue: 60, revoke: 60, redeem: 15, list: 240, usage: 360 };
type Action = keyof typeof hourlyLimits;
const pageSize = 25;
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const positive = (v: unknown, max: number): v is number => count(v) && v > 0 && v <= max;
const isDate = (v: unknown): v is string => typeof v === 'string' && Number.isFinite(Date.parse(v));
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const only = (b: Record<string, unknown>, keys: string[]) => Object.keys(b).every(key => keys.includes(key));
const json = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie' },
});
const digest = (code: string) => createHash('sha256').update(code).digest('hex');
const badInput = () => new CreditError('invalid_coupon', 400, '쿠폰 정보와 사용 기한을 확인해 주세요.');
const unavailable = () => new CreditError('coupon_unavailable', 503, '쿠폰 정보를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.');

export function couponRpcError(error: unknown): never {
  const message = isObject(error) ? error.message : '';
  switch (message) {
    case 'invalid_coupon': throw badInput();
    case 'coupon_inactive': throw new CreditError(message, 409, '사용할 수 없는 쿠폰입니다. 코드와 기한, 사용 인원을 확인해 주세요.');
    case 'member_not_found': throw new CreditError(message, 409, '회원 지갑을 새로고침한 후 다시 시도해 주세요.');
    case 'wallet_limit': throw new CreditError(message, 409, '크레딧 보유 한도를 초과합니다.');
    case 'idempotency_conflict': throw new CreditError(message, 409, '이미 처리된 요청입니다. 발행 내역을 확인해 주세요.');
    default: throw unavailable();
  }
}

// Only masked coupon metadata belongs in list responses, even if the query changes.
function publicRow(row: unknown) {
  if (!isObject(row) || !uuid(row.id) || typeof row.suffix !== 'string' || !/^[A-F0-9]{4}$/.test(row.suffix)
    || !positive(row.amount, 1_000_000) || !positive(row.max_uses, 10_000) || !count(row.uses)
    || row.uses > row.max_uses || !isDate(row.created_at) || !isDate(row.expires_at)
    || (row.revoked_at !== null && !isDate(row.revoked_at))) throw unavailable();
  const { id, suffix, amount, max_uses, uses, created_at, expires_at, revoked_at } = row;
  return { id, suffix, amount, max_uses, uses, created_at, expires_at, revoked_at };
}

export function createCouponHandlers(deps: Dependencies) {
  async function issue(member: User, body: Record<string, unknown>) {
    const { credits, limit, expiresAt, requestId } = body;
    const now = Date.now();
    if (!only(body, ['credits', 'limit', 'expiresAt', 'requestId']) || !positive(credits, 1_000_000)
      || !positive(limit, 10_000) || credits * limit > 1_000_000_000 || !uuid(requestId)
      || !isDate(expiresAt) || new Date(expiresAt).toISOString() !== expiresAt
      || Date.parse(expiresAt) <= now || Date.parse(expiresAt) > now + 366 * 86400000) throw badInput();
    if (!deps.secret) throw unavailable();
    // The same owner and request can recover a lost response without storing the code.
    const request = requestId.toLowerCase();
    const code = createHmac('sha256', deps.secret)
      .update('boto-credit-coupon:v1:' + member.id + ':' + request).digest('hex').slice(0, 24).toUpperCase();
    const data = await deps.rpc('boto_coupon_issue', {
      p_actor: member.id, p_request: request, p_hash: digest(code), p_suffix: code.slice(-4),
      p_amount: credits, p_max: limit, p_expires: expiresAt,
    });
    if (!isObject(data) || !uuid(data.id)) throw unavailable();
    return json({ id: data.id, code: code.match(/.{4}/g)?.join('-') });
  }

  async function redeem(member: User, body: Record<string, unknown>) {
    if (!only(body, ['code']) || typeof body.code !== 'string') throw badInput();
    const code = body.code.replace(/[-\s]/g, '').toUpperCase();
    if (!/^[0-9A-F]{24}$/.test(code)) throw new CreditError('invalid_coupon', 400, '쿠폰 코드 24자리를 확인해 주세요.');
    const data = await deps.rpc('boto_coupon_redeem', { p_user: member.id, p_hash: digest(code) });
    if (!isObject(data) || !positive(data.credits, 1_000_000) || typeof data.replayed !== 'boolean') throw unavailable();
    return json({ credits: data.credits, replayed: data.replayed });
  }

  function handler(action: Action) {
    return async (request: Request) => {
      try {
        const member = await deps.user();
        if (!member || !uuid(member.id)) throw new CreditError('sign_in_required', 401, '로그인이 필요합니다.');
        const expected = request.headers.get('x-boto-member');
        if (expected !== null && expected !== member.id) {
          throw new CreditError('member_changed', 409, '로그인 계정이 바뀌었습니다. 페이지를 새로고침해 주세요.');
        }
        const admin = action !== 'usage' && action !== 'redeem';
        if (admin && (await deps.owner())?.id !== member.id) throw new CreditError('forbidden', 403, '운영자만 관리할 수 있습니다.');
        const mutation = action !== 'list' && action !== 'usage';
        if ((mutation && !request.headers.get('origin')) || !sameSiteMutation(request, deps.siteUrl)) {
          throw new CreditError('forbidden', 403, '허용되지 않은 요청입니다.');
        }
        const blocked = await deps.guard(request, 'credits-coupon-' + action, hourlyLimits[action], member.id);
        if (blocked) return blocked;
        if (action === 'list') {
          const page = new URL(request.url).searchParams.get('page') ?? '1';
          if (!/^[1-9]\d{0,5}$/.test(page)) throw badInput();
          const rows = await deps.list(member.id, (Number(page) - 1) * pageSize, pageSize + 1);
          return json({ coupons: rows.slice(0, pageSize).map(publicRow), hasMore: rows.length > pageSize });
        }
        if (action === 'usage') {
          const data = await deps.rpc('boto_credit_month_usage', { p_user: member.id });
          if (!isObject(data) || !count(data.credits) || !count(data.generations)) throw unavailable();
          return json({ credits: data.credits, generations: data.generations });
        }
        const body = await readJsonObject(request, 1024);
        if (!body) throw badInput();
        if (action === 'redeem') return await redeem(member, body);
        if (action === 'issue') return await issue(member, body);
        if (!only(body, ['id']) || !uuid(body.id)) throw badInput();
        const id = body.id.toLowerCase();
        const data = await deps.rpc('boto_coupon_revoke', { p_actor: member.id, p_coupon: id });
        if (!isObject(data) || data.id !== id || data.revoked !== true) throw unavailable();
        return json({ id, revoked: true });
      } catch (error) {
        const e = error instanceof CreditError ? error : unavailable();
        return json({ error: e.message, code: e.code }, e.status);
      }
    };
  }

  return {
    issue: handler('issue'), list: handler('list'), revoke: handler('revoke'),
    redeem: handler('redeem'), usage: handler('usage'),
  };
}
