import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import { STARTING_CHIPS } from '../src/wallet/wallet.constants';
import type { DemoAccount, WalletHistory } from '../src/wallet/wallet.types';

type ErrorBody = {
  code: string;
  message: string;
};

describe('Demo wallet (e2e)', () => {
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

  it('creates a demo player with a wallet and starting chips', async () => {
    const created = await request(app.getHttpServer())
      .post('/auth/demo')
      .expect(201);
    const account = created.body as DemoAccount;

    expect(account.userId).toEqual(expect.any(String));
    expect(account.walletId).toEqual(expect.any(String));
    expect(account.displayName).toBe('Демо-игрок');
    expect(account.balance).toBe(STARTING_CHIPS);

    await request(app.getHttpServer())
      .get('/wallet/balance')
      .set('X-User-Id', account.userId)
      .expect(200)
      .expect({ balance: STARTING_CHIPS });

    const topupKey = `e2e-topup-${account.userId}`;
    await request(app.getHttpServer())
      .post('/wallet/topup')
      .set('X-User-Id', account.userId)
      .set('Idempotency-Key', topupKey)
      .send({ amount: 500 })
      .expect(200)
      .expect({ balance: STARTING_CHIPS + 500 });

    await request(app.getHttpServer())
      .post('/wallet/topup')
      .set('X-User-Id', account.userId)
      .set('Idempotency-Key', topupKey)
      .send({ amount: 500 })
      .expect(200)
      .expect({ balance: STARTING_CHIPS + 500 });

    const historyResponse = await request(app.getHttpServer())
      .get('/wallet/history')
      .set('X-User-Id', account.userId)
      .expect(200);
    const history = historyResponse.body as WalletHistory;

    expect(history.entries).toHaveLength(2);
    expect(history.entries[0].entryType).toBe('demo_topup');
    expect(history.entries[1].entryType).toBe('demo_grant');
  });

  it('rejects wallet access without a demo session', async () => {
    const response = await request(app.getHttpServer())
      .get('/wallet/balance')
      .expect(401);

    expect(response.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
  });

  it('rejects an invalid topup amount', async () => {
    const created = await request(app.getHttpServer()).post('/auth/demo');
    const account = created.body as DemoAccount;

    const response = await request(app.getHttpServer())
      .post('/wallet/topup')
      .set('X-User-Id', account.userId)
      .send({ amount: 0 })
      .expect(400);
    const error = response.body as ErrorBody;

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(typeof error.message).toBe('string');
  });
});
