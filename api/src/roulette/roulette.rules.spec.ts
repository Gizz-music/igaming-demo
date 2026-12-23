import {
  EVEN_MONEY_PAYOUT_MULTIPLIER,
  RED_POCKETS,
  STRAIGHT_PAYOUT_MULTIPLIER,
} from './roulette.constants';
import {
  isWinningBet,
  pocketColor,
  settleSpin,
  spinPocket,
} from './roulette.rules';

describe('roulette rules', () => {
  it('spins a pocket from the European wheel', () => {
    expect(spinPocket(() => 0)).toBe(0);
    expect(spinPocket(() => 36)).toBe(36);
  });

  it('colors zero green and uses the European red set', () => {
    expect(pocketColor(0)).toBe('green');
    expect(pocketColor(1)).toBe('red');
    expect(pocketColor(2)).toBe('black');
    expect(RED_POCKETS).toHaveLength(18);
    for (const pocket of RED_POCKETS) {
      expect(pocketColor(pocket)).toBe('red');
      expect(isWinningBet('red', null, pocket)).toBe(true);
    }
  });

  it('pays a straight hit and misses a different pocket', () => {
    expect(settleSpin('straight', 17, 17, 10)).toEqual({
      result: 'win',
      payout: 10 * STRAIGHT_PAYOUT_MULTIPLIER,
    });
    expect(settleSpin('straight', 17, 18, 10)).toEqual({
      result: 'lose',
      payout: 0,
    });
    expect(settleSpin('straight', 0, 0, 20)).toEqual({
      result: 'win',
      payout: 20 * STRAIGHT_PAYOUT_MULTIPLIER,
    });
  });

  it('pays even-money outside bets and loses them on zero', () => {
    expect(settleSpin('red', null, 1, 50)).toEqual({
      result: 'win',
      payout: 50 * EVEN_MONEY_PAYOUT_MULTIPLIER,
    });
    expect(settleSpin('black', null, 2, 50)).toEqual({
      result: 'win',
      payout: 50 * EVEN_MONEY_PAYOUT_MULTIPLIER,
    });
    expect(settleSpin('even', null, 18, 10)).toEqual({
      result: 'win',
      payout: 10 * EVEN_MONEY_PAYOUT_MULTIPLIER,
    });
    expect(settleSpin('odd', null, 17, 10)).toEqual({
      result: 'win',
      payout: 10 * EVEN_MONEY_PAYOUT_MULTIPLIER,
    });
    expect(settleSpin('low', null, 18, 10)).toEqual({
      result: 'win',
      payout: 10 * EVEN_MONEY_PAYOUT_MULTIPLIER,
    });
    expect(settleSpin('high', null, 19, 10)).toEqual({
      result: 'win',
      payout: 10 * EVEN_MONEY_PAYOUT_MULTIPLIER,
    });
    expect(isWinningBet('red', null, 0)).toBe(false);
    expect(isWinningBet('black', null, 0)).toBe(false);
    expect(isWinningBet('odd', null, 0)).toBe(false);
    expect(isWinningBet('low', null, 0)).toBe(false);
    expect(isWinningBet('high', null, 0)).toBe(false);
    expect(settleSpin('even', null, 0, 10)).toEqual({
      result: 'lose',
      payout: 0,
    });
    expect(settleSpin('black', null, 0, 10)).toEqual({
      result: 'lose',
      payout: 0,
    });
    expect(settleSpin('odd', null, 0, 10)).toEqual({
      result: 'lose',
      payout: 0,
    });
    expect(settleSpin('low', null, 0, 10)).toEqual({
      result: 'lose',
      payout: 0,
    });
    expect(settleSpin('high', null, 0, 10)).toEqual({
      result: 'lose',
      payout: 0,
    });
  });
});
