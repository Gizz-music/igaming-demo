import type { ROULETTE_BET_KINDS } from './roulette.constants';

export type RouletteBetKind = (typeof ROULETTE_BET_KINDS)[number];

export const ROULETTE_SPIN_RESULTS = ['win', 'lose'] as const;
export type RouletteSpinResult = (typeof ROULETTE_SPIN_RESULTS)[number];

export type RoulettePocketColor = 'green' | 'red' | 'black';

export type RouletteSpinView = {
  id: string;
  bet: number;
  kind: RouletteBetKind;
  number: number | null;
  pocket: number;
  color: RoulettePocketColor;
  result: RouletteSpinResult;
  payout: number;
  balance: number;
};

export type RouletteSpinResponse = {
  spin: RouletteSpinView | null;
  balance: number;
};
