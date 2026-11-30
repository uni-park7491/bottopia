import { CreditError } from '../lib/credits/types.ts';

// Storage-contract double only. The RPC's atomic accounting is covered by the
// database invariant checks; these tests exercise the real provider handler.
export function billingFixture({ reserveError, quoteError, attachError, settleError, maxActive = 4 } = {}) {
  const operations = new Map();
  const calls = { quote: [], reserve: [], attach: [], unknown: [], settle: [], find: [] };
  const key = (user, operation) => `${user}/${operation}`;
  const billing = {
    quote(input, provider) {
      calls.quote.push({ input, provider });
      if (quoteError) throw quoteError;
      return { credits: 10, estimatedCostMicrousd: 659100, priceVersion: 'unit-fixture-v1' };
    },
    async reserve(user, input, provider, fingerprint, quote) {
      calls.reserve.push({ user, input, provider, fingerprint, quote });
      if (reserveError) throw reserveError;
      const id = key(user, input.operationId), prior = operations.get(id);
      if (prior) {
        if (prior.fingerprint !== fingerprint) throw new CreditError('idempotency_conflict', 409, 'request conflict');
        return { created: false, operation: { ...prior } };
      }
      if ([...operations.values()].filter(row => !['succeeded', 'failed'].includes(row.state)).length >= maxActive) throw new CreditError('queue_full', 429, 'four active jobs');
      const row = { id, user_id: user, operation_id: input.operationId, fingerprint, provider, model: input.modelId, credits: quote.credits, price_version: quote.priceVersion, state: 'submitting', task_id: null, receipt: null, created_at: '', updated_at: '' };
      operations.set(id, row);
      return { created: true, operation: { ...row } };
    },
    async attach(user, operation, taskId, receipt) {
      calls.attach.push({ user, operation, taskId, receipt });
      if (attachError) throw attachError;
      Object.assign(operations.get(key(user, operation)), { task_id: taskId, receipt, state: 'queued' });
    },
    async markUnknown(user, operation, code) { calls.unknown.push({ user, operation, code }); operations.get(key(user, operation)).state = 'unknown'; },
    async settle(user, operation, state, actualCostMicrousd) {
      calls.settle.push({ user, operation, state, actualCostMicrousd });
      if (settleError) throw settleError;
      const row = operations.get(key(user, operation));
      if (row && !['succeeded', 'failed'].includes(row.state)) row.state = state;
    },
    async find(user, operation) { calls.find.push({ user, operation }); return operations.get(key(user, operation)) ?? null; },
  };
  return { billing, calls, operations };
}
