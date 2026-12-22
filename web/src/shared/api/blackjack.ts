import { apiRequest } from './http';

export type CardSuit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type CardRank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export type BlackjackCard = {
  rank: CardRank;
  suit: CardSuit;
};

export type BlackjackRoundStatus = 'player_turn' | 'finished';

export type BlackjackRoundResult =
  | 'player_blackjack'
  | 'player_win'
  | 'dealer_win'
  | 'push';

export type BlackjackRound = {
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
  round: BlackjackRound | null;
};

export function fetchBlackjackRound(
  userId: string,
): Promise<BlackjackRoundResponse> {
  return apiRequest<BlackjackRoundResponse>('/blackjack/round', { userId });
}

export function startBlackjackRound(
  userId: string,
  bet: number,
  idempotencyKey: string,
): Promise<BlackjackRound> {
  return apiRequest<BlackjackRound>('/blackjack/round', {
    method: 'POST',
    userId,
    idempotencyKey,
    body: { bet },
  });
}

export function hitBlackjack(userId: string): Promise<BlackjackRound> {
  return apiRequest<BlackjackRound>('/blackjack/hit', {
    method: 'POST',
    userId,
  });
}

export function standBlackjack(userId: string): Promise<BlackjackRound> {
  return apiRequest<BlackjackRound>('/blackjack/stand', {
    method: 'POST',
    userId,
  });
}
