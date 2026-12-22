import { MigrationInterface, QueryRunner } from 'typeorm';

export class BlackjackHandsActions1797932000000 implements MigrationInterface {
  name = 'BlackjackHandsActions1797932000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE blackjack_rounds
        ADD COLUMN hands JSONB,
        ADD COLUMN active_hand_index INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN from_split BOOLEAN NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      UPDATE blackjack_rounds
      SET hands = jsonb_build_array(
        jsonb_build_object(
          'cards', player_cards,
          'bet', bet,
          'status', CASE WHEN status = 'finished' THEN 'done' ELSE 'playing' END,
          'fromSplit', false,
          'result', result,
          'payout', payout
        )
      )
    `);

    await queryRunner.query(`
      ALTER TABLE blackjack_rounds
        ALTER COLUMN hands SET NOT NULL
    `);

    await queryRunner.query(`
      CREATE TABLE blackjack_actions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
        round_id UUID NOT NULL REFERENCES blackjack_rounds (id) ON DELETE RESTRICT,
        action TEXT NOT NULL CHECK (action IN ('hit', 'stand', 'double', 'split')),
        idempotency_key TEXT NOT NULL UNIQUE,
        response JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE blackjack_actions');
    await queryRunner.query(`
      ALTER TABLE blackjack_rounds
        DROP COLUMN hands,
        DROP COLUMN active_hand_index,
        DROP COLUMN from_split
    `);
  }
}
