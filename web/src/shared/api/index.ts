export { fetchHealth } from './health';
export type { Health } from './health';
export { createDemoAccount, fetchDemoAccount } from './auth';
export type { DemoAccount } from './auth';
export { fetchWalletHistory, topupWallet } from './wallet';
export type {
  LedgerEntryType,
  WalletHistory,
  WalletHistoryItem,
} from './wallet';
export {
  doubleBlackjack,
  fetchBlackjackRound,
  hitBlackjack,
  splitBlackjack,
  standBlackjack,
  startBlackjackRound,
} from './blackjack';
export type {
  BlackjackCard,
  BlackjackHand,
  BlackjackHandStatus,
  BlackjackRound,
  BlackjackRoundResponse,
  BlackjackRoundResult,
  BlackjackRoundStatus,
  CardRank,
  CardSuit,
} from './blackjack';
export { fetchSlotsSpin, spinSlots } from './slots';
export type {
  SlotSymbol,
  SlotsSpin,
  SlotsSpinResponse,
  SlotsSpinResult,
} from './slots';
export { fetchRouletteSpin, spinRoulette } from './roulette';
export type {
  RouletteBet,
  RouletteBetKind,
  RoulettePocketColor,
  RouletteSpin,
  RouletteSpinResponse,
  RouletteSpinResult,
} from './roulette';
export { askConsultant } from './consultant';
export type { ConsultantAskResponse } from './consultant';
export { ApiError } from './http';
