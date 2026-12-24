import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import {
  CONSULTANT_FALLBACK,
  CONSULTANT_TOPICS,
  MAX_QUESTION_LENGTH,
} from '../src/consultant/consultant.constants';
import type { ConsultantAskResponse } from '../src/consultant/consultant.types';

type ErrorBody = {
  code: string;
  message: string;
};

describe('Consultant chat (e2e)', () => {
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

  it('returns the topic reply for a known question without a demo session', async () => {
    const response = await request(app.getHttpServer())
      .post('/consultant/ask')
      .send({ question: 'Как войти?' })
      .expect(200);
    const body = response.body as ConsultantAskResponse;

    expect(body).toEqual({ reply: CONSULTANT_TOPICS[1].reply });
  });

  it('returns the fallback reply for an unknown question', async () => {
    const response = await request(app.getHttpServer())
      .post('/consultant/ask')
      .send({ question: 'Какая сегодня погода?' })
      .expect(200);
    const body = response.body as ConsultantAskResponse;

    expect(body).toEqual({ reply: CONSULTANT_FALLBACK });
  });

  it('accepts a question of exactly 280 characters', async () => {
    const response = await request(app.getHttpServer())
      .post('/consultant/ask')
      .send({ question: 'а'.repeat(MAX_QUESTION_LENGTH) })
      .expect(200);
    const body = response.body as ConsultantAskResponse;

    expect(body).toEqual({ reply: CONSULTANT_FALLBACK });
  });

  it('rejects an empty or whitespace-only question', async () => {
    const empty = await request(app.getHttpServer())
      .post('/consultant/ask')
      .send({ question: '' })
      .expect(400);
    const whitespace = await request(app.getHttpServer())
      .post('/consultant/ask')
      .send({ question: '   ' })
      .expect(400);

    expect(empty.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Некорректные данные запроса',
    });
    expect((whitespace.body as ErrorBody).code).toBe('VALIDATION_ERROR');
    expect(typeof (whitespace.body as ErrorBody).message).toBe('string');
  });

  it('rejects a question longer than 280 characters', async () => {
    const response = await request(app.getHttpServer())
      .post('/consultant/ask')
      .send({ question: 'а'.repeat(MAX_QUESTION_LENGTH + 1) })
      .expect(400);
    const error = response.body as ErrorBody;

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(typeof error.message).toBe('string');
  });

  it('rejects a request without question', async () => {
    const response = await request(app.getHttpServer())
      .post('/consultant/ask')
      .send({})
      .expect(400);
    const error = response.body as ErrorBody;

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(typeof error.message).toBe('string');
  });

  it('rejects a non-string question', async () => {
    const response = await request(app.getHttpServer())
      .post('/consultant/ask')
      .send({ question: 42 })
      .expect(400);

    expect(response.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Некорректные данные запроса',
    });
  });
});
