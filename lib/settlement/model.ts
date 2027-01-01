export const amountLabels = {
  fee: '제작·운영 수수료', received: '수수료 입금 누계', media: '광고주 매체비',
  production: '유료 제작 원가', labor: '인건비', trial: '무료 시안 원가',
  coupon: '쿠폰 원가', other: '기타 직접비',
} as const;
export const amountKeys = Object.keys(amountLabels) as (keyof typeof amountLabels)[];
export const maxAmount = 100_000_000_000;
export const statusLabels = { draft: '초안', verified: '증빙 확인', void: '취소' } as const;
export const pendingLabels = { submitting: '접수 중', queued: '대기 중', running: '생성 중', unknown: '공급자 확인 필요' } as const;
export type Period = { from: string; to: string };
export type Amounts = Record<keyof typeof amountLabels, number>;
// Money actually charged or received must be entered explicitly. Never reset an edited order.
export function initialAmounts(order: Amounts | null) {
  return Object.fromEntries(amountKeys.map(key => [key, order ? String(order[key]) :
    key === 'fee' || key === 'received' ? '' : '0']));
}
export type Entry = Amounts & {
  order_ref: string; day: string; label: string; status: keyof typeof statusLabels; evidence: string;
};
export type Save = { requestId: string; expectedRevision: number; entry: Entry };
export type Order = Entry & { revision: number; recorded_at: string };
export type Report = {
  asOf: string;
  orders: Order[];
  flow: {
    grants: number; coupons: number; reservations: number; spent: number; returned: number;
    cost_microusd: number; known_costs: number; missing_costs: number;
  };
  balances: { available: number; reserved: number };
  pending: {
    id: string; provider: string; model: string; state: keyof typeof pendingLabels; credits: number; created_at: string;
  }[];
};

export function kstDay(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10);
}

export function economics(amounts: Amounts) {
  const { labor, production, trial, coupon, other, fee, received } = amounts;
  const costs = labor + production + trial + coupon + other;
  const profit = fee - costs;
  return { costs, profit, outstanding: fee - received, margin: fee === 0 ? null : (profit / fee) * 100 };
}

// The date range is the order's accounting date. Received is cumulative on those
// orders, never a claim about cash movements during that calendar period.
export function summarize(orders: Order[]) {
  const totals: Amounts = { fee: 0, received: 0, media: 0, labor: 0, production: 0, trial: 0, coupon: 0, other: 0 };
  let verified = 0, open = 0, drafts = 0;
  for (const order of orders) {
    if (order.status === 'draft') drafts++;
    if (order.status !== 'verified') continue;
    verified++;
    if (order.received < order.fee) open++;
    for (const key of amountKeys) totals[key] += order[key];
  }
  return { ...totals, ...economics(totals), verified, open, drafts };
}
