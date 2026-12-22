import { randomInt } from 'crypto';
import {
  BLACKJACK_SCORE,
  DEALER_STAND_SCORE,
  INITIAL_HAND_SIZE,
} from './blackjack.constants';
import {
  CARD_RANKS,
  CARD_SUITS,
  type BlackjackCard,
  type BlackjackRoundResult,
  type CardRank,
} from './blackjack.types';

export function createDeck(): BlackjackCard[] {
  return CARD_SUITS.flatMap((suit) =>
    CARD_RANKS.map((rank) => ({ rank, suit })),
  );
}

export function shuffleDeck(
  deck: BlackjackCard[],
  nextIndex: (maxExclusive: number) => number = (maxExclusive) =>
    randomInt(maxExclusive),
): BlackjackCard[] {
  const shuffled = [...deck];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = nextIndex(index + 1);
    const current = shuffled[index];
    shuffled[index] = shuffled[swapIndex];
    shuffled[swapIndex] = current;
  }

  return shuffled;
}

export function drawCard(deck: BlackjackCard[]): {
  card: BlackjackCard;
  deck: BlackjackCard[];
} {
  const card = deck[deck.length - 1];
  if (!card) {
    throw new Error('Deck is empty');
  }

  return { card, deck: deck.slice(0, -1) };
}

export function cardValue(rank: CardRank): number {
  if (rank === 'A') {
    return 11;
  }
  if (rank === 'K' || rank === 'Q' || rank === 'J' || rank === '10') {
    return 10;
  }
  return Number(rank);
}

export function handValue(cards: BlackjackCard[]): number {
  let total = 0;
  let aces = 0;

  for (const card of cards) {
    total += cardValue(card.rank);
    if (card.rank === 'A') {
      aces += 1;
    }
  }

  while (total > BLACKJACK_SCORE && aces > 0) {
    total -= 10;
    aces -= 1;
  }

  return total;
}

export function isBlackjack(cards: BlackjackCard[]): boolean {
  return (
    cards.length === INITIAL_HAND_SIZE && handValue(cards) === BLACKJACK_SCORE
  );
}

export function isBust(cards: BlackjackCard[]): boolean {
  return handValue(cards) > BLACKJACK_SCORE;
}

export function playDealer(
  dealerCards: BlackjackCard[],
  deck: BlackjackCard[],
): { dealerCards: BlackjackCard[]; deck: BlackjackCard[] } {
  const nextDealer = [...dealerCards];
  let nextDeck = [...deck];

  while (handValue(nextDealer) < DEALER_STAND_SCORE) {
    const drawn = drawCard(nextDeck);
    nextDealer.push(drawn.card);
    nextDeck = drawn.deck;
  }

  return { dealerCards: nextDealer, deck: nextDeck };
}

export function settleRound(
  playerCards: BlackjackCard[],
  dealerCards: BlackjackCard[],
  bet: number,
): { result: BlackjackRoundResult; payout: number } {
  const playerBlackjack = isBlackjack(playerCards);
  const dealerBlackjack = isBlackjack(dealerCards);

  if (playerBlackjack && dealerBlackjack) {
    return { result: 'push', payout: bet };
  }
  if (playerBlackjack) {
    return {
      result: 'player_blackjack',
      payout: bet + Math.floor((bet * 3) / 2),
    };
  }
  if (dealerBlackjack || isBust(playerCards)) {
    return { result: 'dealer_win', payout: 0 };
  }
  if (isBust(dealerCards)) {
    return { result: 'player_win', payout: bet * 2 };
  }

  const playerScore = handValue(playerCards);
  const dealerScore = handValue(dealerCards);

  if (playerScore > dealerScore) {
    return { result: 'player_win', payout: bet * 2 };
  }
  if (playerScore < dealerScore) {
    return { result: 'dealer_win', payout: 0 };
  }

  return { result: 'push', payout: bet };
}
