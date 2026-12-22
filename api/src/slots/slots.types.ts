import type { SLOT_SYMBOLS } from './slots.constants';

export type SlotSymbol = (typeof SLOT_SYMBOLS)[number];

export const SPIN_RESULTS = ['three_kind', 'pair', 'lose'] as const;
export type SlotsSpinResult = (typeof SPIN_RESULTS)[number];

export type SlotsSpinView = {
  id: string;
  bet: number;
  reels: SlotSymbol[];
  result: SlotsSpinResult;
  payout: number;
  balance: number;
};

export type SlotsSpinResponse = {
  spin: SlotsSpinView | null;
  balance: number;
};
