import type {
  BlackjackCard,
  BlackjackRoundResult,
  CardSuit,
} from '../../../shared/api';

const suitSymbols: Record<CardSuit, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const resultLabels: Record<BlackjackRoundResult, string> = {
  player_blackjack: 'Блэкджек! Выплата 3:2',
  player_win: 'Победа. Выплата 1:1',
  dealer_win: 'Дилер выиграл',
  push: 'Ничья. Ставка возвращена',
};

export function formatCard(card: BlackjackCard): string {
  return `${card.rank}${suitSymbols[card.suit]}`;
}

export function isRedSuit(suit: CardSuit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

export function resultLabel(result: BlackjackRoundResult): string {
  return resultLabels[result];
}
