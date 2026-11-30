import type { GenerationRequest } from '../canvas/types.ts';

export type CreditQuote = { credits: number; estimatedCostMicrousd: number; priceVersion: string };
export type CreditOperation = {
  id: string; user_id: string; operation_id: string; fingerprint: string; provider: string; model: string;
  credits: number; price_version: string; state: 'submitting'|'queued'|'running'|'unknown'|'succeeded'|'failed';
  task_id: string|null; receipt: string|null; created_at: string; updated_at: string;
};
export interface CanvasBilling {
  quote(input: GenerationRequest, provider: string): CreditQuote;
  reserve(userId: string, input: GenerationRequest, provider: string, fingerprint: string, quote: CreditQuote): Promise<{created: boolean; operation: CreditOperation}>;
  attach(userId: string, operationId: string, taskId: string, receipt: string): Promise<void>;
  markUnknown(userId: string, operationId: string, code: string): Promise<void>;
  settle(userId: string, operationId: string, state: 'queued'|'running'|'succeeded'|'failed', actualCostMicrousd?: number): Promise<void>;
  find(userId: string, operationId: string): Promise<CreditOperation|null>;
}
export class CreditError extends Error {
  code:string;
  status:number;
  constructor(code:string,status:number,message:string) { super(message); this.name='CreditError'; this.code=code; this.status=status; }
}
