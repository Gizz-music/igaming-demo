import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type {
  RouletteBetKind,
  RouletteSpinResult,
} from '../../roulette/roulette.types';

@Entity({ name: 'roulette_spins' })
export class RouletteSpinEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'int' })
  bet: number;

  @Column({ type: 'text' })
  kind: RouletteBetKind;

  @Column({ type: 'int', nullable: true })
  number: number | null;

  @Column({ type: 'int' })
  pocket: number;

  @Column({ type: 'text' })
  result: RouletteSpinResult;

  @Column({ type: 'int' })
  payout: number;

  @Column({ name: 'idempotency_key', type: 'text', unique: true })
  idempotencyKey: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
