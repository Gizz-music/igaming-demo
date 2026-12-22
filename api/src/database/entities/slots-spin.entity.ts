import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { SlotSymbol, SlotsSpinResult } from '../../slots/slots.types';

@Entity({ name: 'slots_spins' })
export class SlotsSpinEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'int' })
  bet: number;

  @Column({ type: 'jsonb' })
  reels: SlotSymbol[];

  @Column({ type: 'text' })
  result: SlotsSpinResult;

  @Column({ type: 'int' })
  payout: number;

  @Column({ name: 'idempotency_key', type: 'text', unique: true })
  idempotencyKey: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
