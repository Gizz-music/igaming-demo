import { MigrationInterface, QueryRunner } from 'typeorm';

export class BlackjackSchema1797931000000 implements MigrationInterface {
  name = 'BlackjackSchema1797931000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE blackjack_rounds (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
        bet INTEGER NOT NULL CHECK (bet > 0),
        status TEXT NOT NULL CHECK (status IN ('player_turn', 'finished')),
        player_cards JSONB NOT NULL,
        dealer_cards JSONB NOT NULL,
        remaining_deck JSONB NOT NULL,
        result TEXT CHECK (
          result IS NULL
          OR result IN ('player_blackjack', 'player_win', 'dealer_win', 'push')
        ),
        payout INTEGER NOT NULL DEFAULT 0 CHECK (payout >= 0),
        start_idempotency_key TEXT NOT NULL UNIQUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX blackjack_rounds_one_active_per_user
        ON blackjack_rounds (user_id)
        WHERE status = 'player_turn'
    `);

    await queryRunner.query(`
      CREATE INDEX blackjack_rounds_user_id_created_at_idx
        ON blackjack_rounds (user_id, created_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE blackjack_rounds');
  }
}
