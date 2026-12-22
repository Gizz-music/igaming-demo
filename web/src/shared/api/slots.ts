import { apiRequest } from './http';

export type SlotSymbol = 'cherry' | 'lemon' | 'bell' | 'bar' | 'seven';

export type SlotsSpinResult = 'three_kind' | 'pair' | 'lose';

export type SlotsSpin = {
  id: string;
  bet: number;
  reels: SlotSymbol[];
  result: SlotsSpinResult;
  payout: number;
  balance: number;
};

export type SlotsSpinResponse = {
  spin: SlotsSpin | null;
  balance: number;
};

export function fetchSlotsSpin(userId: string): Promise<SlotsSpinResponse> {
  return apiRequest<SlotsSpinResponse>('/slots/spin', { userId });
}

export function spinSlots(
  userId: string,
  bet: number,
  idempotencyKey: string,
): Promise<SlotsSpin> {
  return apiRequest<SlotsSpin>('/slots/spin', {
    method: 'POST',
    userId,
    idempotencyKey,
    body: { bet },
  });
}
