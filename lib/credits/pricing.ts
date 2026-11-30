import { estimateGenerationCost } from '../canvas/models.ts';
import type { GenerationRequest } from '../canvas/types.ts';
import { CreditError, type CreditQuote } from './types.ts';

// Normalization unit, not a sale price or a promise of the provider's final charge.
// Public Sume catalog retrieved 2026-12-01: 720p 219700 microUSD/second * 30s.
export const BASELINE_COST_MICROUSD = 6_591_000;
export const BASELINE_CREDITS = 100;
export const CREDIT_PRICE_VERSION = 'sume-public-2026-12-01-v1';

export function quoteCredits(input: GenerationRequest, provider: string, enabled: boolean): CreditQuote {
  if (!enabled) throw new CreditError('pricing_not_ready',503,'생성별 크레딧 요율을 준비하고 있습니다.');
  // Other providers need their own reviewed price version before members can spend.
  if (provider !== 'sume') throw new CreditError('pricing_not_ready',503,'이 공급자의 크레딧 요율을 확인하고 있습니다.');
  const price=estimateGenerationCost(input,provider);
  if (price.amount===null || !Number.isFinite(price.amount) || price.amount<=0) throw new CreditError('quote_unavailable',400,'이 참조 조합은 비용이 확정되지 않아 생성할 수 없습니다.');
  const micros=Math.round(price.amount*1_000_000);
  if (!Number.isSafeInteger(micros) || micros<=0 || micros>1_000_000_000) throw new CreditError('quote_unavailable',400,'생성 비용을 확인해주세요.');
  const credits=Number((BigInt(micros)*BigInt(100)+BigInt(BASELINE_COST_MICROUSD)-BigInt(1))/BigInt(BASELINE_COST_MICROUSD));
  return {credits:Math.max(1,credits),estimatedCostMicrousd:micros,priceVersion:CREDIT_PRICE_VERSION};
}
