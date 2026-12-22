import { MigrationInterface, QueryRunner } from 'typeorm';

export class WalletSchema1797930000000 implements MigrationInterface {
  name = 'WalletSchema1797930000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        display_name TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE wallets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE RESTRICT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE ledger_entries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        wallet_id UUID NOT NULL REFERENCES wallets (id) ON DELETE RESTRICT,
        amount BIGINT NOT NULL CHECK (amount <> 0),
        entry_type TEXT NOT NULL CHECK (
          entry_type IN ('demo_grant', 'demo_topup', 'bet', 'payout')
        ),
        idempotency_key TEXT NOT NULL UNIQUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE INDEX ledger_entries_wallet_id_created_at_idx
        ON ledger_entries (wallet_id, created_at)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE ledger_entries');
    await queryRunner.query('DROP TABLE wallets');
    await queryRunner.query('DROP TABLE users');
  }
}
