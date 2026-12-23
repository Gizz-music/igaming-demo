import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import { MIN_BET } from '../src/roulette/roulette.constants';
import type {
  RouletteSpinResponse,
  RouletteSpinView,
} from '../src/roulette/roulette.types';
import { STARTING_CHIPS } from '../src/wallet/wallet.constants';
import type { DemoAccount, WalletHistory } from '../src/wallet/wallet.types';
import { setWalletBalance } from './set-wallet-balance';

type ErrorBody = {
  code: string;
  message: string;
};

describe('Roulette (e2e)', () => {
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

  it('spins, updates the wallet and replays the same idempotency key', async () => {
    const created = await request(app.getHttpServer())
      .post('/auth/demo')
      .expect(201);
    const account = created.body as DemoAccount;
    const bet = 50;
    const key = `e2e-roulette-${account.userId}`;
    const body = { bet, kind: 'red' };

    await request(app.getHttpServer())
      .get('/roulette/spin')
      .set('X-User-Id', account.userId)
      .expect(200)
      .expect({ spin: null, balance: STARTING_CHIPS });

    const first = await request(app.getHttpServer())
      .post('/roulette/spin')
      .set('X-User-Id', account.userId)
      .set('Idempotency-Key', key)
      .send(body)
      .expect(200);
    const spin = first.body as RouletteSpinView;

    expect(spin.bet).toBe(bet);
    expect(spin.kind).toBe('red');
    expect(spin.number).toBeNull();
    expect(spin.pocket).toBeGreaterThanOrEqual(0);
    expect(spin.pocket).toBeLessThanOrEqual(36);
    expect(spin.balance).toBe(STARTING_CHIPS - bet + spin.payout);

    const second = await request(app.getHttpServer())
      .post('/roulette/spin')
      .set('X-User-Id', account.userId)
      .set('Idempotency-Key', key)
      .send(body)
      .expect(200);
    expect((second.body as RouletteSpinView).id).toBe(spin.id);
    expect((second.body as RouletteSpinView).balance).toBe(spin.balance);

    const current = await request(app.getHttpServer())
      .get('/roulette/spin')
      .set('X-User-Id', account.userId)
      .expect(200);
    expect((current.body as RouletteSpinResponse).spin?.id).toBe(spin.id);

    await request(app.getHttpServer())
      .get('/wallet/balance')
      .set('X-User-Id', account.userId)
      .expect(200)
      .expect({ balance: spin.balance });

    const historyResponse = await request(app.getHttpServer())
      .get('/wallet/history')
      .set('X-User-Id', account.userId)
      .expect(200);
    const history = historyResponse.body as WalletHistory;
    const betEntry = history.entries.find((entry) => entry.entryType === 'bet');
    expect(betEntry?.amount).toBe(-bet);
    if (spin.payout > 0) {
      const payoutEntry = history.entries.find(
        (entry) => entry.entryType === 'payout',
      );
      expect(payoutEntry?.amount).toBe(spin.payout);
    }
  });

  it('rejects the same idempotency key with a different bet body', async () => {
    const created = await request(app.getHttpServer()).post('/auth/demo');
    const account = created.body as DemoAccount;
    const key = `e2e-roulette-conflict-${account.userId}`;

    await request(app.getHttpServer())
      .post('/roulette/spin')
      .set('X-User-Id', account.userId)
      .set('Idempotency-Key', key)
      .send({ bet: MIN_BET, kind: 'straight', number: 7 })
      .expect(200);

    const conflicts = [
      { bet: MIN_BET + 10, kind: 'straight', number: 7 },
      { bet: MIN_BET, kind: 'red' },
      { bet: MIN_BET, kind: 'straight', number: 8 },
    ];

    for (const body of conflicts) {
      const response = await request(app.getHttpServer())
        .post('/roulette/spin')
        .set('X-User-Id', account.userId)
        .set('Idempotency-Key', key)
        .send(body)
        .expect(409);
      const error = response.body as ErrorBody;
      expect(error.code).toBe('IDEMPOTENCY_CONFLICT');
      expect(typeof error.message).toBe('string');
      expect(error.message.length).toBeGreaterThan(0);
      expect(error).not.toHaveProperty('stack');
      expect(Object.keys(error).sort()).toEqual(['code', 'message']);
    }
  });

  it('rejects a spin without Idempotency-Key', async () => {
    const created = await request(app.getHttpServer()).post('/auth/demo');
    const account = created.body as DemoAccount;

    const response = await request(app.getHttpServer())
      .post('/roulette/spin')
      .set('X-User-Id', account.userId)
      .send({ bet: MIN_BET, kind: 'black' })
      .expect(400);

    const error = response.body as ErrorBody;
    expect(error.code).toBe('IDEMPOTENCY_KEY_REQUIRED');
    expect(typeof error.message).toBe('string');
    expect(error).not.toHaveProperty('stack');
    expect(Object.keys(error).sort()).toEqual(['code', 'message']);
  });

  it('rejects roulette without a demo session', async () => {
    const response = await request(app.getHttpServer())
      .post('/roulette/spin')
      .send({ bet: MIN_BET, kind: 'odd' })
      .expect(401);

    expect(response.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
  });

  it('rejects a spin when the wallet cannot cover the bet', async () => {
    const created = await request(app.getHttpServer()).post('/auth/demo');
    const account = created.body as DemoAccount;
    await setWalletBalance(app, account.userId, MIN_BET - 1);

    const response = await request(app.getHttpServer())
      .post('/roulette/spin')
      .set('X-User-Id', account.userId)
      .set('Idempotency-Key', `e2e-roulette-funds-${account.userId}`)
      .send({ bet: MIN_BET, kind: 'low' })
      .expect(409);
    expect((response.body as ErrorBody).code).toBe('INSUFFICIENT_FUNDS');
  });

  it('rejects a straight bet without a pocket number', async () => {
    const created = await request(app.getHttpServer()).post('/auth/demo');
    const account = created.body as DemoAccount;

    const response = await request(app.getHttpServer())
      .post('/roulette/spin')
      .set('X-User-Id', account.userId)
      .set('Idempotency-Key', `e2e-roulette-straight-${account.userId}`)
      .send({ bet: MIN_BET, kind: 'straight' })
      .expect(400);

    expect((response.body as ErrorBody).code).toBe('VALIDATION_ERROR');
  });
});
