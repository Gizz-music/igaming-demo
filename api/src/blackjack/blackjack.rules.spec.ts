import {
  canDoubleHand,
  canSplitHand,
  createDeck,
  handValue,
  isBlackjack,
  isBust,
  isPair,
  playDealer,
  settleHands,
  settleRound,
  shuffleDeck,
  summarizeHands,
} from './blackjack.rules';
import type { BlackjackCard, BlackjackHand } from './blackjack.types';

function card(
  rank: BlackjackCard['rank'],
  suit: BlackjackCard['suit'] = 'spades',
): BlackjackCard {
  return { rank, suit };
}

function hand(
  cards: BlackjackCard[],
  extras: Partial<BlackjackHand> = {},
): BlackjackHand {
  return {
    cards,
    bet: 50,
    status: 'playing',
    fromSplit: false,
    result: null,
    payout: 0,
    ...extras,
  };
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

  it('allows double only on the first two cards of an unsplit hand', () => {
    expect(canDoubleHand(hand([card('5'), card('6')]), false)).toBe(true);
    expect(canDoubleHand(hand([card('5'), card('6'), card('2')]), false)).toBe(
      false,
    );
    expect(
      canDoubleHand(hand([card('5'), card('6')], { fromSplit: true }), true),
    ).toBe(false);
  });

  it('allows split only for two cards of the same rank', () => {
    expect(isPair([card('8'), card('8', 'hearts')])).toBe(true);
    expect(isPair([card('10'), card('K')])).toBe(false);
    expect(canSplitHand(hand([card('9'), card('9', 'clubs')]), 1, false)).toBe(
      true,
    );
    expect(canSplitHand(hand([card('9'), card('8')]), 1, false)).toBe(false);
    expect(canSplitHand(hand([card('9'), card('9', 'clubs')]), 2, true)).toBe(
      false,
    );
  });

  it('pays doubled bets 1:1 and split blackjack as a regular win', () => {
    expect(
      settleRound(
        [card('5'), card('6'), card('10')],
        [card('10'), card('7')],
        100,
      ),
    ).toEqual({ result: 'player_win', payout: 200 });

    const splitHands = settleHands(
      [
        hand([card('A'), card('K')], { fromSplit: true, bet: 50 }),
        hand([card('A'), card('9')], { fromSplit: true, bet: 50 }),
      ],
      [card('10'), card('8')],
    );

    expect(splitHands[0]).toMatchObject({
      result: 'player_win',
      payout: 100,
    });
    expect(splitHands[1]).toMatchObject({
      result: 'player_win',
      payout: 100,
    });
    expect(summarizeHands(splitHands)).toEqual({
      result: 'player_win',
      payout: 200,
    });
  });
});
