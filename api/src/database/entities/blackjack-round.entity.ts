import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  BlackjackCard,
  BlackjackHand,
  BlackjackRoundResult,
  BlackjackRoundStatus,
} from '../../blackjack/blackjack.types';

@Entity({ name: 'blackjack_rounds' })
export class BlackjackRoundEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'int' })
  bet: number;

  @Column({ type: 'text' })
  status: BlackjackRoundStatus;

  @Column({ name: 'player_cards', type: 'jsonb' })
  playerCards: BlackjackCard[];

  @Column({ name: 'dealer_cards', type: 'jsonb' })
  dealerCards: BlackjackCard[];

  @Column({ name: 'remaining_deck', type: 'jsonb' })
  remainingDeck: BlackjackCard[];

  @Column({ type: 'jsonb' })
  hands: BlackjackHand[];

  @Column({ name: 'active_hand_index', type: 'int' })
  activeHandIndex: number;

  @Column({ name: 'from_split', type: 'boolean' })
  fromSplit: boolean;

  @Column({ type: 'text', nullable: true })
  result: BlackjackRoundResult | null;

  @Column({ type: 'int' })
  payout: number;

  @Column({ name: 'start_idempotency_key', type: 'text', unique: true })
  startIdempotencyKey: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
