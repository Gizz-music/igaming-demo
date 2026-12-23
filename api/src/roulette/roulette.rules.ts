import { randomInt } from 'crypto';
import {
  EVEN_MONEY_PAYOUT_MULTIPLIER,
  MAX_POCKET,
  MIN_POCKET,
  RED_POCKETS,
  STRAIGHT_PAYOUT_MULTIPLIER,
} from './roulette.constants';
import type {
  RouletteBetKind,
  RoulettePocketColor,
  RouletteSpinResult,
} from './roulette.types';

const RED_POCKET_SET = new Set<number>(RED_POCKETS);

export function spinPocket(
  nextIndex: (maxExclusive: number) => number = (maxExclusive) =>
    randomInt(maxExclusive),
): number {
  return MIN_POCKET + nextIndex(MAX_POCKET - MIN_POCKET + 1);
}

export function pocketColor(pocket: number): RoulettePocketColor {
  if (pocket === 0) {
    return 'green';
  }
  return RED_POCKET_SET.has(pocket) ? 'red' : 'black';
}

export function isWinningBet(
  kind: RouletteBetKind,
  number: number | null,
  pocket: number,
): boolean {
  if (kind === 'straight') {
    return number === pocket;
  }

  if (pocket === 0) {
    return false;
  }

  if (kind === 'red') {
    return pocketColor(pocket) === 'red';
  }
  if (kind === 'black') {
    return pocketColor(pocket) === 'black';
  }
  if (kind === 'even') {
    return pocket % 2 === 0;
  }
  if (kind === 'odd') {
    return pocket % 2 === 1;
  }
  if (kind === 'low') {
    return pocket >= 1 && pocket <= 18;
  }
  return pocket >= 19 && pocket <= 36;
}

export function settleSpin(
  kind: RouletteBetKind,
  number: number | null,
  pocket: number,
  bet: number,
): { result: RouletteSpinResult; payout: number } {
  if (!isWinningBet(kind, number, pocket)) {
    return { result: 'lose', payout: 0 };
  }

  const multiplier =
    kind === 'straight'
      ? STRAIGHT_PAYOUT_MULTIPLIER
      : EVEN_MONEY_PAYOUT_MULTIPLIER;

  return { result: 'win', payout: bet * multiplier };
}
