export const CARD_SUITS = ['hearts', 'diamonds', 'clubs', 'spades'] as const;
export const CARD_RANKS = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
] as const;

export type CardSuit = (typeof CARD_SUITS)[number];
export type CardRank = (typeof CARD_RANKS)[number];

export type BlackjackCard = {
  rank: CardRank;
  suit: CardSuit;
};

export const ROUND_STATUSES = ['player_turn', 'finished'] as const;
export type BlackjackRoundStatus = (typeof ROUND_STATUSES)[number];

export const ROUND_RESULTS = [
  'player_blackjack',
  'player_win',
  'dealer_win',
  'push',
] as const;
export type BlackjackRoundResult = (typeof ROUND_RESULTS)[number];

export type BlackjackRoundView = {
  id: string;
  bet: number;
  status: BlackjackRoundStatus;
  playerCards: BlackjackCard[];
  dealerCards: BlackjackCard[];
  dealerHoleHidden: boolean;
  playerScore: number;
  dealerScore: number;
  result: BlackjackRoundResult | null;
  payout: number;
  balance: number;
};

export type BlackjackRoundResponse = {
  round: BlackjackRoundView | null;
};
