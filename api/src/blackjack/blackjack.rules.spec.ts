import {
  createDeck,
  handValue,
  isBlackjack,
  isBust,
  playDealer,
  settleRound,
  shuffleDeck,
} from './blackjack.rules';
import type { BlackjackCard } from './blackjack.types';

function card(
  rank: BlackjackCard['rank'],
  suit: BlackjackCard['suit'] = 'spades',
): BlackjackCard {
  return { rank, suit };
}

describe('blackjack rules', () => {
  it('builds a 52-card deck and keeps every card after shuffle', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);

    const shuffled = shuffleDeck(deck, () => 0);
    expect(shuffled).toHaveLength(52);
    expect(
      new Set(shuffled.map((item) => `${item.rank}${item.suit}`)).size,
    ).toBe(52);
  });

  it('counts aces as 11 or 1 and face cards as 10', () => {
    expect(handValue([card('A'), card('9')])).toBe(20);
    expect(handValue([card('A'), card('9'), card('5')])).toBe(15);
    expect(handValue([card('A'), card('A')])).toBe(12);
    expect(handValue([card('K'), card('Q')])).toBe(20);
    expect(handValue([card('10'), card('7'), card('5')])).toBe(22);
    expect(isBust([card('10'), card('7'), card('5')])).toBe(true);
  });

  it('detects blackjack only on the first two cards', () => {
    expect(isBlackjack([card('A'), card('K')])).toBe(true);
    expect(isBlackjack([card('A'), card('10')])).toBe(true);
    expect(isBlackjack([card('A'), card('9')])).toBe(false);
    expect(isBlackjack([card('7'), card('7'), card('7')])).toBe(false);
  });

  it('stands on 17 including soft 17 and hits below 17', () => {
    const standSoft = playDealer(
      [card('A'), card('6')],
      [card('5'), card('2')],
    );
    expect(standSoft.dealerCards).toEqual([card('A'), card('6')]);
    expect(handValue(standSoft.dealerCards)).toBe(17);

    const hitSixteen = playDealer(
      [card('10'), card('6')],
      [card('9'), card('5')],
    );
    expect(hitSixteen.dealerCards).toEqual([card('10'), card('6'), card('5')]);
    expect(handValue(hitSixteen.dealerCards)).toBe(21);
  });

  it('pays 1:1, 3:2, push and loss', () => {
    expect(
      settleRound([card('10'), card('9')], [card('10'), card('8')], 50),
    ).toEqual({ result: 'player_win', payout: 100 });
    expect(
      settleRound([card('A'), card('K')], [card('10'), card('8')], 50),
    ).toEqual({ result: 'player_blackjack', payout: 125 });
    expect(
      settleRound([card('A'), card('K')], [card('A'), card('Q')], 50),
    ).toEqual({ result: 'push', payout: 50 });
    expect(
      settleRound([card('10'), card('8')], [card('10'), card('9')], 50),
    ).toEqual({ result: 'dealer_win', payout: 0 });
    expect(
      settleRound([card('10'), card('8')], [card('10'), card('8')], 50),
    ).toEqual({ result: 'push', payout: 50 });
    expect(
      settleRound(
        [card('10'), card('9'), card('5')],
        [card('10'), card('6')],
        50,
      ),
    ).toEqual({ result: 'dealer_win', payout: 0 });
    expect(
      settleRound(
        [card('10'), card('8')],
        [card('10'), card('6'), card('K')],
        50,
      ),
    ).toEqual({ result: 'player_win', payout: 100 });
  });
});
