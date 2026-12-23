import { MigrationInterface, QueryRunner } from 'typeorm';

export class RouletteSchema1797934000000 implements MigrationInterface {
  name = 'RouletteSchema1797934000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE roulette_spins (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
        bet INTEGER NOT NULL CHECK (bet > 0),
        kind TEXT NOT NULL CHECK (kind IN ('straight', 'red', 'black', 'even', 'odd', 'low', 'high')),
        number INTEGER CHECK (number IS NULL OR (number >= 0 AND number <= 36)),
        pocket INTEGER NOT NULL CHECK (pocket >= 0 AND pocket <= 36),
        result TEXT NOT NULL CHECK (result IN ('win', 'lose')),
        payout INTEGER NOT NULL DEFAULT 0 CHECK (payout >= 0),
        idempotency_key TEXT NOT NULL UNIQUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CHECK (
          (kind = 'straight' AND number IS NOT NULL)
          OR (kind <> 'straight' AND number IS NULL)
        )
      )
    `);

    await queryRunner.query(`
      CREATE INDEX roulette_spins_user_id_created_at_idx
        ON roulette_spins (user_id, created_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE roulette_spins');
  }
}
