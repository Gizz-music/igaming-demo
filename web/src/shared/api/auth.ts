import { apiRequest } from './http';

export type DemoAccount = {
  userId: string;
  displayName: string;
  walletId: string;
  balance: number;
};

export function createDemoAccount(): Promise<DemoAccount> {
  return apiRequest<DemoAccount>('/auth/demo', { method: 'POST' });
}

export function fetchDemoAccount(userId: string): Promise<DemoAccount> {
  return apiRequest<DemoAccount>('/auth/me', { userId });
}
