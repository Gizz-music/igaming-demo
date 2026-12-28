import { LedgerEntryType } from '../database/entities/ledger-entry.entity';

export type WalletBalance = {
  balance: number;
};

export type WalletHistoryItem = {
  id: string;
  amount: number;
  entryType: LedgerEntryType;
  createdAt: string;
};

export type WalletHistory = {
  entries: WalletHistoryItem[];
};

export type DemoAccount = {
  userId: string;
  displayName: string;
  walletId: string;
  balance: number;
};

export type DemoSession = DemoAccount & {
  token: string;
};

export type WalletEventPayload = {
  userId: string;
  walletId: string;
  amount: number;
  balance: number;
};
