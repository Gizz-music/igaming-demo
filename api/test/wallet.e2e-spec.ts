import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import { STARTING_CHIPS } from '../src/wallet/wallet.constants';
import type { DemoSession, WalletHistory } from '../src/wallet/wallet.types';
import { bearer, createDemoSession } from './demo-session';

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

  it('creates a demo player with a wallet, starting chips and a token', async () => {
    const created = await request(app.getHttpServer())
      .post('/auth/demo')
      .expect(201);
    const account = created.body as DemoSession;

    expect(account.userId).toEqual(expect.any(String));
    expect(account.walletId).toEqual(expect.any(String));
    expect(account.displayName).toBe('Демо-игрок');
    expect(account.balance).toBe(STARTING_CHIPS);
    expect(account.token).toEqual(expect.any(String));
    expect(account.token.length).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .get('/wallet/balance')
      .set('Authorization', bearer(account.token))
      .expect(200)
      .expect({ balance: STARTING_CHIPS });

    const topupKey = `e2e-topup-${account.userId}`;
    await request(app.getHttpServer())
      .post('/wallet/topup')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', topupKey)
      .send({ amount: 500 })
      .expect(200)
      .expect({ balance: STARTING_CHIPS + 500 });

    await request(app.getHttpServer())
      .post('/wallet/topup')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', topupKey)
      .send({ amount: 500 })
      .expect(200)
      .expect({ balance: STARTING_CHIPS + 500 });

    const historyResponse = await request(app.getHttpServer())
      .get('/wallet/history')
      .set('Authorization', bearer(account.token))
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

  it('rejects wallet access with a broken token', async () => {
    const response = await request(app.getHttpServer())
      .get('/wallet/balance')
      .set('Authorization', 'Bearer not-a-valid-token')
      .expect(401);

    expect(response.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
    expect(response.body).not.toHaveProperty('stack');
  });

  it('rejects wallet access with an expired token', async () => {
    const account = await createDemoSession(app);
    const secret = process.env.SESSION_SECRET;
    expect(secret).toEqual(expect.any(String));

    const expired = jwt.sign({ userId: account.userId }, secret as string, {
      expiresIn: -10,
      algorithm: 'HS256',
    });

    const response = await request(app.getHttpServer())
      .get('/wallet/balance')
      .set('Authorization', bearer(expired))
      .expect(401);

    expect(response.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
    expect(response.body).not.toHaveProperty('stack');
  });

  it('rejects wallet access with a raw X-User-Id header', async () => {
    const account = await createDemoSession(app);

    const response = await request(app.getHttpServer())
      .get('/wallet/balance')
      .set('X-User-Id', account.userId)
      .expect(401);

    expect(response.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
    expect(response.body).not.toHaveProperty('stack');
  });

  it('rejects an invalid topup amount', async () => {
    const account = await createDemoSession(app);

    const response = await request(app.getHttpServer())
      .post('/wallet/topup')
      .set('Authorization', bearer(account.token))
      .send({ amount: 0 })
      .expect(400);
    const error = response.body as ErrorBody;

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(typeof error.message).toBe('string');
  });
});
