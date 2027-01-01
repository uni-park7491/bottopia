import { z } from 'zod';
import { readJsonObject, sameSiteMutation } from '../request-policy.ts';
import { ordersCsv } from './csv.ts';
import { kstDay, maxAmount, type Report } from './model.ts';

type Identity = { id: string } | null;
type Dependencies = {
  user: () => Promise<Identity>;
  owner: () => Promise<Identity>;
  siteUrl?: string;
  guard: (request: Request, action: string, limit: number, userId: string) => Promise<Response | null>;
  rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
};

const day = z.iso.date().refine(v => v >= '2000-01-01' && v <= '2099-12-31');
const period = z.strictObject({ from: day, to: day, format: z.enum(['json', 'csv']).default('json') })
  .refine(p => p.to >= p.from && Date.parse(p.to) - Date.parse(p.from) <= 365 * 86400000);
const nonnegative = z.int().nonnegative();
const won = nonnegative.max(maxAmount);
const text = z.string().trim().regex(/^[^\p{Cc}\p{Cs}\u2028\u2029]*$/u);
const entry = z.strictObject({
  order_ref: z.string().regex(/^[A-Z0-9][A-Z0-9._/-]{0,47}$/),
  day, label: text.min(1).max(80), evidence: text.max(200),
  status: z.enum(['draft', 'verified', 'void']),
  fee: won, received: won, media: won, labor: won, production: won, trial: won, coupon: won, other: won,
});
const save = z.strictObject({
  requestId: z.uuid(), expectedRevision: nonnegative.max(2147483646), entry,
}).refine(({ entry: e, expectedRevision }) => e.received <= e.fee &&
  (e.status === 'draft' ? e.received === 0 : Array.from(e.evidence).length >= 4) &&
  (e.status !== 'verified' || e.day <= kstDay()) && (e.status !== 'void' || expectedRevision > 0));
const instant = z.iso.datetime({ offset: true });
const report = z.strictObject({
  asOf: instant,
  orders: z.array(entry.extend({ revision: z.int().positive(), recorded_at: instant })).max(1000),
  balances: z.strictObject({ available: nonnegative, reserved: nonnegative }),
  flow: z.strictObject({ grants: nonnegative, coupons: nonnegative, reservations: nonnegative, spent: nonnegative,
    returned: nonnegative, cost_microusd: nonnegative, known_costs: nonnegative, missing_costs: nonnegative }),
  pending: z.array(z.strictObject({
    id: z.uuid(), provider: z.string(), model: z.string(), state: z.enum(['submitting', 'queued', 'running', 'unknown']),
    credits: nonnegative, created_at: instant,
  })),
});
const receipt = z.strictObject({ revision: z.int().positive(), replayed: z.boolean() });
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff' };
const json = (value: unknown, status = 200) => Response.json(value, { status, headers });
const failure = (status: number, error: string) => json({ error }, status);

export function createSettlementHandlers(deps: Dependencies) {
  const protect = (fn: (r: Request, ownerId: string) => Promise<Response>) => async (r: Request) => {
    try {
      const u = await deps.user();
      if (!u) return failure(401, '로그인이 필요합니다.');
      if ((await deps.owner())?.id !== u.id || r.headers.get('sec-fetch-site') === 'cross-site')
        return failure(403, '운영자만 이용할 수 있습니다.');
      return await fn(r, u.id);
    } catch {
      return failure(503, '정산 기록을 확인할 수 없습니다. 잠시 후 다시 조회해 주세요.');
    }
  };
  return {
    get: protect(async r => {
      const query = new URL(r.url).searchParams;
      const parsed = period.safeParse(Object.fromEntries(query));
      if (!parsed.success || query.size !== new Set(query.keys()).size)
        return failure(400, '시작일과 종료일을 366일 이내로 지정해 주세요.');
      const { from, to, format } = parsed.data;
      const { data, error } = await deps.rpc('boto_settlement_report', { p_from: from, p_to: to });
      if (error?.message === 'period_too_large') return failure(422, '주문이 1,000건을 넘습니다. 조회 기간을 줄여 주세요.');
      if (error) throw error;
      const result: Report = report.parse(data);
      if (format === 'csv') return new Response(ordersCsv(result.orders), { headers: {
        ...headers, 'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="settlement-' + from + '_' + to + '.csv"',
      } });
      return json(result);
    }),
    post: protect(async (r, ownerId) => {
      if (!r.headers.get('origin') || !sameSiteMutation(r, deps.siteUrl)) return failure(403, '허용되지 않은 요청입니다.');
      const blocked = await deps.guard(r, 'settlement-save', 120, ownerId);
      if (blocked) return blocked;
      const parsed = save.safeParse(await readJsonObject(r, 4096));
      if (!parsed.success) return failure(400, '주문번호, 날짜, 원 단위 금액과 증빙 메모를 확인해 주세요.');
      const { requestId, expectedRevision, entry: item } = parsed.data;
      const { data, error } = await deps.rpc('boto_settlement_save', {
        p_actor: ownerId, p_request: requestId, p_expected: expectedRevision, p_entry: item,
      });
      if (error?.message === 'revision_conflict' || error?.message === 'invalid_entry')
        return failure(409, '주문번호가 중복되거나 기록이 변경되었습니다. 다시 조회해 최신 주문을 확인해 주세요.');
      if (error) throw error;
      return json(receipt.parse(data));
    }),
  };
}
