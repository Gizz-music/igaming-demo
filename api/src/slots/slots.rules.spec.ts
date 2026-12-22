import { PAIR_MULTIPLIER, THREE_KIND_MULTIPLIER } from './slots.constants';
import { settleSpin, spinReels } from './slots.rules';

describe('slots rules', () => {
  it('spins three symbols from the paytable', () => {
    const reels = spinReels(() => 0);
    expect(reels).toEqual(['cherry', 'cherry', 'cherry']);
  });

  it('pays three of a kind from the fixed table', () => {
    expect(settleSpin(['seven', 'seven', 'seven'], 10)).toEqual({
      result: 'three_kind',
      payout: 10 * THREE_KIND_MULTIPLIER.seven,
    });
    expect(settleSpin(['cherry', 'cherry', 'cherry'], 20)).toEqual({
      result: 'three_kind',
      payout: 20 * THREE_KIND_MULTIPLIER.cherry,
    });
  });

  it('pays a pair separately from three of a kind', () => {
    expect(settleSpin(['bar', 'lemon', 'bar'], 50)).toEqual({
      result: 'pair',
      payout: 50 * PAIR_MULTIPLIER,
    });
  });

  it('pays nothing when all reels differ', () => {
    expect(settleSpin(['cherry', 'lemon', 'bell'], 50)).toEqual({
      result: 'lose',
      payout: 0,
    });
  });
});
