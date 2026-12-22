import { randomInt } from 'crypto';
import {
  PAIR_MULTIPLIER,
  REEL_COUNT,
  SLOT_SYMBOLS,
  THREE_KIND_MULTIPLIER,
} from './slots.constants';
import type { SlotSymbol, SlotsSpinResult } from './slots.types';

export function spinReels(
  nextIndex: (maxExclusive: number) => number = (maxExclusive) =>
    randomInt(maxExclusive),
): SlotSymbol[] {
  return Array.from({ length: REEL_COUNT }, () => {
    return SLOT_SYMBOLS[nextIndex(SLOT_SYMBOLS.length)];
  });
}

export function settleSpin(
  reels: SlotSymbol[],
  bet: number,
): { result: SlotsSpinResult; payout: number } {
  const counts = new Map<SlotSymbol, number>();
  for (const symbol of reels) {
    counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
  }

  const three = [...counts.entries()].find(([, count]) => count === 3);
  if (three) {
    return {
      result: 'three_kind',
      payout: bet * THREE_KIND_MULTIPLIER[three[0]],
    };
  }

  if ([...counts.values()].some((count) => count === 2)) {
    return { result: 'pair', payout: bet * PAIR_MULTIPLIER };
  }

  return { result: 'lose', payout: 0 };
}
