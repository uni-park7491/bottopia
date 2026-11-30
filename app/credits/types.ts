export type CreditTransaction = {
  id: string;
  kind: 'grant' | 'reserve' | 'capture' | 'release';
  amount: number;
  createdAt: string;
  reason?: string;
};

export type CreditWallet = {
  userId: string;
  availableCredits: number;
  reservedCredits: number;
  recentTransactions: CreditTransaction[];
  canManageCredits: boolean;
  pricingConfigured: boolean;
  activeOperations: CreditOperation[];
};

export type CreditOperation = {
  operationId: string;
  state: 'submitting' | 'queued' | 'running' | 'unknown';
  credits: number;
  receipt: string | null;
  createdAt: string;
};

export type CreditMember = {
  id: string;
  handle: string;
  displayName: string;
  availableCredits: number;
  reservedCredits: number;
};

export function validCreditBalance(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
