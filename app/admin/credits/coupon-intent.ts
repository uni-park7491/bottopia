export type CouponIntent = { requestId: string; credits: number; limit: number; expiresAt: string };

export function kstDay(stamp: number) {
  return new Date(stamp + 9 * 3600000).toISOString().slice(0, 10);
}

export function couponExpiration(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error('날짜를 확인해 주세요.');
  const time = Date.parse(day + 'T23:59:59.999+09:00');
  if (!Number.isFinite(time) || kstDay(time) !== day) throw new Error('날짜를 확인해 주세요.');
  return new Date(time).toISOString();
}

// Store only the pending request. The code stays in memory while it is displayed.
export function readCouponIntent(raw: string | null): CouponIntent | null {
  if (raw === null) return null;
  const { requestId, credits, limit, expiresAt } = JSON.parse(raw);
  if (typeof requestId !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(requestId)
    || !Number.isSafeInteger(credits) || credits < 1 || credits > 1_000_000
    || !Number.isSafeInteger(limit) || limit < 1 || limit > 10_000 || limit * credits > 1_000_000_000
    || typeof expiresAt !== 'string' || !Number.isFinite(Date.parse(expiresAt))
    || couponExpiration(kstDay(Date.parse(expiresAt))) !== expiresAt) throw new Error('발행 요청을 확인해 주세요.');
  return { requestId, credits, limit, expiresAt };
}
