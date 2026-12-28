import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import type { DemoAccount } from '../src/wallet/wallet.types';
import { bearer, createDemoSession } from './demo-session';

describe('Demo auth (e2e)', () => {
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

  it('returns the account for a valid bearer token without a token field', async () => {
    const session = await createDemoSession(app);

    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', bearer(session.token))
      .expect(200);
    const account = response.body as DemoAccount;

    expect(account).toEqual({
      userId: session.userId,
      displayName: session.displayName,
      walletId: session.walletId,
      balance: session.balance,
    });
    expect(account).not.toHaveProperty('token');
  });

  it('returns the other player account for that player token', async () => {
    const first = await createDemoSession(app);
    const second = await createDemoSession(app);

    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', bearer(second.token))
      .expect(200);
    const account = response.body as DemoAccount;

    expect(account.userId).toBe(second.userId);
    expect(account.userId).not.toBe(first.userId);
    expect(account.walletId).toBe(second.walletId);
    expect(account).not.toHaveProperty('token');
  });

  it('rejects /auth/me without a token', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .expect(401);

    expect(response.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
    expect(response.body).not.toHaveProperty('stack');
  });

  it('rejects /auth/me with a broken signature', async () => {
    const session = await createDemoSession(app);
    const secret = process.env.SESSION_SECRET;
    expect(secret).toEqual(expect.any(String));

    const forged = jwt.sign({ userId: session.userId }, `${secret}-other`, {
      expiresIn: 60,
      algorithm: 'HS256',
    });

    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', bearer(forged))
      .expect(401);

    expect(response.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
    expect(response.body).not.toHaveProperty('stack');
  });

  it('rejects /auth/me with an expired token', async () => {
    const session = await createDemoSession(app);
    const secret = process.env.SESSION_SECRET;
    expect(secret).toEqual(expect.any(String));

    const expired = jwt.sign({ userId: session.userId }, secret as string, {
      expiresIn: -10,
      algorithm: 'HS256',
    });

    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', bearer(expired))
      .expect(401);

    expect(response.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
    expect(response.body).not.toHaveProperty('stack');
  });

  it('rejects /auth/me with a raw X-User-Id header', async () => {
    const session = await createDemoSession(app);

    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('X-User-Id', session.userId)
      .expect(401);

    expect(response.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
  });
});
