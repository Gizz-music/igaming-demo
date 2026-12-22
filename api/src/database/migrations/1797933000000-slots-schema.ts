import { MigrationInterface, QueryRunner } from 'typeorm';

export class SlotsSchema1797933000000 implements MigrationInterface {
  name = 'SlotsSchema1797933000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE slots_spins (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
        bet INTEGER NOT NULL CHECK (bet > 0),
        reels JSONB NOT NULL,
        result TEXT NOT NULL CHECK (result IN ('three_kind', 'pair', 'lose')),
        payout INTEGER NOT NULL DEFAULT 0 CHECK (payout >= 0),
        idempotency_key TEXT NOT NULL UNIQUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE INDEX slots_spins_user_id_created_at_idx
        ON slots_spins (user_id, created_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE slots_spins');
  }
}
