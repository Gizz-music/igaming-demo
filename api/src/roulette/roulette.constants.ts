export const MIN_BET = 10;
export const MAX_BET = 500;
export const MIN_POCKET = 0;
export const MAX_POCKET = 36;
export const STRAIGHT_PAYOUT_MULTIPLIER = 36;
export const EVEN_MONEY_PAYOUT_MULTIPLIER = 2;

export const ROULETTE_BET_KINDS = [
  'straight',
  'red',
  'black',
  'even',
  'odd',
  'low',
  'high',
] as const;

export const RED_POCKETS = [
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
] as const;
