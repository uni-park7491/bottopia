export type GrantInput = { userId: string; credits: number; reason: string };
export type GrantIntent = { requestId: string; input: GrantInput; state: 'pending' | 'confirmed' };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sameInput = (a: GrantInput, b: GrantInput) => a.userId === b.userId && a.credits === b.credits && a.reason === b.reason;

export function validGrantInput(value: unknown): value is GrantInput {
  if (!value || typeof value !== 'object') return false;
  const input = value as Partial<GrantInput>;
  return typeof input.userId === 'string' && uuid.test(input.userId)
    && typeof input.credits === 'number' && Number.isSafeInteger(input.credits) && input.credits > 0 && input.credits <= 1_000_000
    && typeof input.reason === 'string' && input.reason.trim().length > 0 && input.reason.length <= 200;
}

export function readStoredGrant(raw: string | null): GrantIntent | null {
  if (raw === null) return null;
  try {
    const data = JSON.parse(raw);
    if (data?.version !== 1 || typeof data.requestId !== 'string' || !uuid.test(data.requestId) || !validGrantInput(data.input)) throw new Error();
    return { requestId: data.requestId, input: { userId: data.input.userId, credits: data.input.credits, reason: data.input.reason }, state: 'pending' };
  } catch { throw new Error('이전에 보관한 지급 요청을 읽지 못했습니다. 지급 내역을 먼저 확인해주세요.'); }
}

export function serializeGrant(intent: GrantIntent) {
  return JSON.stringify({ version: 1, requestId: intent.requestId, input: intent.input });
}

export function grantDefinitelyRejected(status: number, body: unknown, hadPriorUncertainty: boolean): boolean {
  // A retry can be denied by auth/rate limiting before the server checks the
  // original request. That denial says nothing about an earlier lost response.
  return !hadPriorUncertainty && status >= 400 && status < 500 && Boolean(body && typeof body === 'object' && 'error' in body && typeof body.error === 'string');
}

// Reuse an intent after a lost response or duplicate click. A different request
// cannot replace an unresolved one, even if a caller bypasses disabled inputs.
export class GrantIntentTracker {
  private current: GrantIntent | null = null;

  restore(intent: GrantIntent) { this.current = { ...intent, input: { ...intent.input }, state: 'pending' }; }

  prepare(input: GrantInput, createId: () => string): GrantIntent {
    if (!validGrantInput(input)) throw new Error('회원, 크레딧 수와 지급 사유를 확인해주세요.');
    if (this.current && sameInput(this.current.input, input)) return this.current;
    if (this.current?.state === 'pending') throw new Error('이전 지급 결과를 먼저 확인해주세요.');
    const requestId = createId();
    if (!uuid.test(requestId)) throw new Error('지급 요청을 준비하지 못했습니다.');
    this.current = { requestId, input: { ...input }, state: 'pending' };
    return this.current;
  }

  confirm(requestId: string) {
    if (this.current?.requestId === requestId) this.current.state = 'confirmed';
  }

  reject(requestId: string) {
    if (this.current?.requestId === requestId) this.current = null;
  }

  beginNewInput() {
    if (this.current?.state === 'confirmed') this.current = null;
  }
}
