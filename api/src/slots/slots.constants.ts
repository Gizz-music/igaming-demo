export const MIN_BET = 10;
export const MAX_BET = 500;
export const REEL_COUNT = 3;

export const SLOT_SYMBOLS = [
  'cherry',
  'lemon',
  'bell',
  'bar',
  'seven',
] as const;

export const THREE_KIND_MULTIPLIER = {
  cherry: 4,
  lemon: 6,
  bell: 8,
  bar: 12,
  seven: 20,
} as const;

export const PAIR_MULTIPLIER = 1;
