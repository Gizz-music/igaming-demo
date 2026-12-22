import { apiRequest } from './http';

export type WalletBalance = {
  balance: number;
};

export type LedgerEntryType = 'demo_grant' | 'demo_topup' | 'bet' | 'payout';

export type WalletHistoryItem = {
  id: string;
  amount: number;
  entryType: LedgerEntryType;
  createdAt: string;
};

export type WalletHistory = {
  entries: WalletHistoryItem[];
};

export function fetchWalletHistory(userId: string): Promise<WalletHistory> {
  return apiRequest<WalletHistory>('/wallet/history', { userId });
}

export function topupWallet(
  userId: string,
  amount: number,
  idempotencyKey: string,
): Promise<WalletBalance> {
  return apiRequest<WalletBalance>('/wallet/topup', {
    method: 'POST',
    userId,
    idempotencyKey,
    body: { amount },
  });
}
