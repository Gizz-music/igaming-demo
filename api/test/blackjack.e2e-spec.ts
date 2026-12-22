import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import type {
  BlackjackRoundResponse,
  BlackjackRoundView,
} from '../src/blackjack/blackjack.types';
import { MAX_BET, MIN_BET } from '../src/blackjack/blackjack.constants';
import { configureApp } from '../src/common/configure-app';
import { STARTING_CHIPS } from '../src/wallet/wallet.constants';
import type { DemoAccount, WalletHistory } from '../src/wallet/wallet.types';

type ErrorBody = {
  code: string;
  message: string;
};

describe('Blackjack (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('plays a round, hides the dealer hole card and updates the wallet', async () => {
    const created = await request(app.getHttpServer())
      .post('/auth/demo')
      .expect(201);
    const account = created.body as DemoAccount;
    const bet = 50;

    await request(app.getHttpServer())
      .get('/blackjack/round')
      .set('X-User-Id', account.userId)
      .expect(200)
      .expect({ round: null });

    const started = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('X-User-Id', account.userId)
      .set('Idempotency-Key', `e2e-bj-${account.userId}`)
      .send({ bet })
      .expect(200);
    let round = started.body as BlackjackRoundView;

    expect(round.bet).toBe(bet);
    expect(round.playerCards).toHaveLength(2);
    expect(round.balance).toBe(
      round.status === 'finished'
        ? STARTING_CHIPS - bet + round.payout
        : STARTING_CHIPS - bet,
    );

    if (round.status === 'player_turn') {
      expect(round.dealerHoleHidden).toBe(true);
      expect(round.dealerCards).toHaveLength(1);
      expect(round.result).toBeNull();

      const activeAgain = await request(app.getHttpServer())
        .post('/blackjack/round')
        .set('X-User-Id', account.userId)
        .send({ bet })
        .expect(409);
      expect((activeAgain.body as ErrorBody).code).toBe('ROUND_ALREADY_ACTIVE');

      const stood = await request(app.getHttpServer())
        .post('/blackjack/stand')
        .set('X-User-Id', account.userId)
        .expect(200);
      round = stood.body as BlackjackRoundView;
    }

    expect(round.status).toBe('finished');
    expect(round.dealerHoleHidden).toBe(false);
    expect(round.dealerCards.length).toBeGreaterThanOrEqual(2);
    expect(round.result).toEqual(expect.any(String));
    expect(round.balance).toBe(STARTING_CHIPS - bet + round.payout);

    const current = await request(app.getHttpServer())
      .get('/blackjack/round')
      .set('X-User-Id', account.userId)
      .expect(200);
    expect((current.body as BlackjackRoundResponse).round?.id).toBe(round.id);
    expect(
      (current.body as BlackjackRoundResponse).round?.dealerHoleHidden,
    ).toBe(false);

    await request(app.getHttpServer())
      .get('/wallet/balance')
      .set('X-User-Id', account.userId)
      .expect(200)
      .expect({ balance: round.balance });

    const historyResponse = await request(app.getHttpServer())
      .get('/wallet/history')
      .set('X-User-Id', account.userId)
      .expect(200);
    const history = historyResponse.body as WalletHistory;
    const betEntry = history.entries.find((entry) => entry.entryType === 'bet');
    expect(betEntry?.amount).toBe(-bet);

    if (round.payout > 0) {
      const payoutEntry = history.entries.find(
        (entry) => entry.entryType === 'payout',
      );
      expect(payoutEntry?.amount).toBe(round.payout);
    }
  });

  it('replays the same start with the same idempotency key', async () => {
    const created = await request(app.getHttpServer()).post('/auth/demo');
    const account = created.body as DemoAccount;
    const key = `e2e-bj-idem-${account.userId}`;

    const first = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('X-User-Id', account.userId)
      .set('Idempotency-Key', key)
      .send({ bet: MIN_BET })
      .expect(200);
    const second = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('X-User-Id', account.userId)
      .set('Idempotency-Key', key)
      .send({ bet: MIN_BET })
      .expect(200);

    expect((second.body as BlackjackRoundView).id).toBe(
      (first.body as BlackjackRoundView).id,
    );
    expect((second.body as BlackjackRoundView).balance).toBe(
      (first.body as BlackjackRoundView).balance,
    );
  });

  it('rejects blackjack without a demo session', async () => {
    const response = await request(app.getHttpServer())
      .get('/blackjack/round')
      .expect(401);

    expect(response.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
  });

  it('rejects an invalid bet', async () => {
    const created = await request(app.getHttpServer()).post('/auth/demo');
    const account = created.body as DemoAccount;

    const response = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('X-User-Id', account.userId)
      .send({ bet: MAX_BET + 1 })
      .expect(400);

    expect((response.body as ErrorBody).code).toBe('VALIDATION_ERROR');
  });
});
