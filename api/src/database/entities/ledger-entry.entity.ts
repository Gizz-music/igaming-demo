import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export const LEDGER_ENTRY_TYPES = [
  'demo_grant',
  'demo_topup',
  'bet',
  'payout',
] as const;

export type LedgerEntryType = (typeof LEDGER_ENTRY_TYPES)[number];

@Entity({ name: 'ledger_entries' })
@Index('ledger_entries_wallet_id_created_at_idx', ['walletId', 'createdAt'])
export class LedgerEntryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'wallet_id', type: 'uuid' })
  walletId: string;

  @Column({ type: 'bigint' })
  amount: string;

  @Column({ name: 'entry_type', type: 'text' })
  entryType: LedgerEntryType;

  @Column({ name: 'idempotency_key', type: 'text', unique: true })
  idempotencyKey: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
