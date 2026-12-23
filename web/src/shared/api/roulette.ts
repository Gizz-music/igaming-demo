import { apiRequest } from './http';

export type RouletteBetKind =
  | 'straight'
  | 'red'
  | 'black'
  | 'even'
  | 'odd'
  | 'low'
  | 'high';

export type RouletteSpinResult = 'win' | 'lose';

export type RoulettePocketColor = 'green' | 'red' | 'black';

export type RouletteBet = {
  kind: RouletteBetKind;
  number: number | null;
};

export type RouletteSpin = {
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
  spin: RouletteSpin | null;
  balance: number;
};

export function fetchRouletteSpin(
  userId: string,
): Promise<RouletteSpinResponse> {
  return apiRequest<RouletteSpinResponse>('/roulette/spin', { userId });
}

export function spinRoulette(
  userId: string,
  bet: number,
  placed: RouletteBet,
  idempotencyKey: string,
): Promise<RouletteSpin> {
  return apiRequest<RouletteSpin>('/roulette/spin', {
    method: 'POST',
    userId,
    idempotencyKey,
    body:
      placed.kind === 'straight'
        ? { bet, kind: placed.kind, number: placed.number }
        : { bet, kind: placed.kind },
  });
}
