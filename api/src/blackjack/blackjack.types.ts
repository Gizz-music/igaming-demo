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

export const HAND_STATUSES = ['playing', 'stood', 'busted', 'done'] as const;
export type BlackjackHandStatus = (typeof HAND_STATUSES)[number];

export const BLACKJACK_ACTIONS = ['hit', 'stand', 'double', 'split'] as const;
export type BlackjackActionType = (typeof BLACKJACK_ACTIONS)[number];

export type BlackjackHand = {
  cards: BlackjackCard[];
  bet: number;
  status: BlackjackHandStatus;
  fromSplit: boolean;
  result: BlackjackRoundResult | null;
  payout: number;
};

export type BlackjackHandView = {
  cards: BlackjackCard[];
  bet: number;
  status: BlackjackHandStatus;
  score: number;
  result: BlackjackRoundResult | null;
  payout: number;
};

export type BlackjackRoundView = {
  id: string;
  bet: number;
  status: BlackjackRoundStatus;
  playerCards: BlackjackCard[];
  dealerCards: BlackjackCard[];
  dealerHoleHidden: boolean;
  playerScore: number;
  dealerScore: number;
  hands: BlackjackHandView[];
  activeHandIndex: number;
  canHit: boolean;
  canStand: boolean;
  canDouble: boolean;
  canSplit: boolean;
  result: BlackjackRoundResult | null;
  payout: number;
  balance: number;
};

export type BlackjackRoundResponse = {
  round: BlackjackRoundView | null;
};
