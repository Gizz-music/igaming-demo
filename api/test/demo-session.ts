import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import type { DemoSession } from '../src/wallet/wallet.types';

export async function createDemoSession(
  app: INestApplication<App>,
): Promise<DemoSession> {
  const created = await request(app.getHttpServer())
    .post('/auth/demo')
    .expect(201);

  return created.body as DemoSession;
}

export function bearer(token: string): string {
  return `Bearer ${token}`;
}
