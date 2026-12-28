import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { createDeck } from '../src/blackjack/blackjack.rules';
import type {
  BlackjackCard,
  BlackjackRoundResponse,
  BlackjackRoundView,
} from '../src/blackjack/blackjack.types';
import { MAX_BET, MIN_BET } from '../src/blackjack/blackjack.constants';
import { configureApp } from '../src/common/configure-app';
import { STARTING_CHIPS } from '../src/wallet/wallet.constants';
import type { DemoSession, WalletHistory } from '../src/wallet/wallet.types';
import { bearer, createDemoSession } from './demo-session';
import { setWalletBalance } from './set-wallet-balance';

const shuffleDeckMock = jest.fn<BlackjackCard[], [BlackjackCard[]]>();

jest.mock('../src/blackjack/blackjack.rules', () => {
  const actual = jest.requireActual<
    typeof import('../src/blackjack/blackjack.rules')
  >('../src/blackjack/blackjack.rules');
  return {
    ...actual,
    shuffleDeck: (deck: BlackjackCard[]): BlackjackCard[] =>
      shuffleDeckMock(deck),
  };
});

type ErrorBody = {
  code: string;
  message: string;
};

async function createAccount(app: INestApplication<App>): Promise<DemoSession> {
  return createDemoSession(app);
}

function card(
  rank: BlackjackCard['rank'],
  suit: BlackjackCard['suit'],
): BlackjackCard {
  return { rank, suit };
}

function cardKey(item: BlackjackCard): string {
  return `${item.rank}${item.suit}`;
}

function stackedDeck(dealSequence: BlackjackCard[]): BlackjackCard[] {
  const used = new Set(dealSequence.map(cardKey));
  const rest = createDeck().filter((item) => !used.has(cardKey(item)));
  return [...rest, ...[...dealSequence].reverse()];
}

function expectNoRemainingDeck(body: unknown) {
  expect(body).not.toHaveProperty('remainingDeck');

  const round =
    body && typeof body === 'object' && 'round' in body
      ? (body as BlackjackRoundResponse).round
      : undefined;

  if (round) {
    expect(round).not.toHaveProperty('remainingDeck');
  }
}

function expectApiError(body: unknown, code: string) {
  const error = body as ErrorBody;
  expect(error.code).toBe(code);
  expect(typeof error.message).toBe('string');
  expect(error).not.toHaveProperty('stack');
  expect(Object.keys(error).sort()).toEqual(['code', 'message']);
}

async function startUntilPlayerTurn(
  app: INestApplication<App>,
  account: DemoSession,
  bet: number,
  keyPrefix = `e2e-bj-turn-${account.userId}`,
): Promise<BlackjackRoundView> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const started = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', `${keyPrefix}-${attempt}`)
      .send({ bet })
      .expect(200);
    const round = started.body as BlackjackRoundView;
    expectNoRemainingDeck(round);
    if (round.status === 'player_turn') {
      return round;
    }
  }

  throw new Error('Не удалось получить player_turn');
}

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

  beforeEach(() => {
    shuffleDeckMock.mockReset();
    shuffleDeckMock.mockImplementation((deck) =>
      jest
        .requireActual<typeof import('../src/blackjack/blackjack.rules')>(
          '../src/blackjack/blackjack.rules',
        )
        .shuffleDeck(deck),
    );
  });

  it('plays a round, hides the dealer hole card and updates the wallet', async () => {
    const account = await createAccount(app);
    const bet = 50;

    await request(app.getHttpServer())
      .get('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .expect(200)
      .expect({ round: null });

    const started = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', `e2e-bj-${account.userId}`)
      .send({ bet })
      .expect(200);
    let round = started.body as BlackjackRoundView;
    expectNoRemainingDeck(round);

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
        .set('Authorization', bearer(account.token))
        .set('Idempotency-Key', `e2e-bj-active-${account.userId}`)
        .send({ bet })
        .expect(409);
      expect((activeAgain.body as ErrorBody).code).toBe('ROUND_ALREADY_ACTIVE');

      const stood = await request(app.getHttpServer())
        .post('/blackjack/stand')
        .set('Authorization', bearer(account.token))
        .set('Idempotency-Key', `e2e-bj-stand-${account.userId}`)
        .expect(200);
      round = stood.body as BlackjackRoundView;
      expectNoRemainingDeck(round);
    } else {
      expect(round.status).toBe('finished');
      expect(round.dealerHoleHidden).toBe(false);
      expect(round.dealerCards.length).toBeGreaterThanOrEqual(2);
      expect(['player_blackjack', 'dealer_win', 'push']).toContain(
        round.result,
      );
    }

    expect(round.status).toBe('finished');
    expect(round.dealerHoleHidden).toBe(false);
    expect(round.dealerCards.length).toBeGreaterThanOrEqual(2);
    expect(round.result).toEqual(expect.any(String));
    expect(round.balance).toBe(STARTING_CHIPS - bet + round.payout);

    const current = await request(app.getHttpServer())
      .get('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .expect(200);
    expectNoRemainingDeck(current.body);
    expect((current.body as BlackjackRoundResponse).round?.id).toBe(round.id);
    expect(
      (current.body as BlackjackRoundResponse).round?.dealerHoleHidden,
    ).toBe(false);

    await request(app.getHttpServer())
      .get('/wallet/balance')
      .set('Authorization', bearer(account.token))
      .expect(200)
      .expect({ balance: round.balance });

    const historyResponse = await request(app.getHttpServer())
      .get('/wallet/history')
      .set('Authorization', bearer(account.token))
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

  it('reveals the dealer hole card after a player bust', async () => {
    const account = await createAccount(app);
    shuffleDeckMock.mockReturnValue(
      stackedDeck([
        card('10', 'hearts'),
        card('9', 'clubs'),
        card('6', 'diamonds'),
        card('8', 'spades'),
        card('K', 'hearts'),
      ]),
    );

    const started = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', `e2e-bj-bust-start-${account.userId}`)
      .send({ bet: MIN_BET })
      .expect(200);
    let round = started.body as BlackjackRoundView;
    expectNoRemainingDeck(round);
    expect(round.status).toBe('player_turn');
    expect(round.dealerHoleHidden).toBe(true);
    expect(round.dealerCards).toHaveLength(1);

    const hit = await request(app.getHttpServer())
      .post('/blackjack/hit')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', `e2e-bj-bust-${account.userId}`)
      .expect(200);
    round = hit.body as BlackjackRoundView;
    expectNoRemainingDeck(round);

    expect(round.playerScore).toBeGreaterThan(21);
    expect(round.status).toBe('finished');
    expect(round.dealerHoleHidden).toBe(false);
    expect(round.dealerCards.length).toBeGreaterThanOrEqual(2);
    expect(round.result).toBe('dealer_win');
  });

  it('replays hit with the same idempotency key', async () => {
    const account = await createAccount(app);
    await startUntilPlayerTurn(app, account, MIN_BET);
    const key = `e2e-bj-hit-idem-${account.userId}`;

    const first = await request(app.getHttpServer())
      .post('/blackjack/hit')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', key)
      .expect(200);
    const second = await request(app.getHttpServer())
      .post('/blackjack/hit')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', key)
      .expect(200);

    expect(second.body).toEqual(first.body);
    expectNoRemainingDeck(first.body);
  });

  it('replays stand with the same idempotency key', async () => {
    const account = await createAccount(app);
    await startUntilPlayerTurn(app, account, MIN_BET);
    const key = `e2e-bj-stand-idem-${account.userId}`;

    const first = await request(app.getHttpServer())
      .post('/blackjack/stand')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', key)
      .expect(200);
    const second = await request(app.getHttpServer())
      .post('/blackjack/stand')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', key)
      .expect(200);

    expect(second.body).toEqual(first.body);
    expect((first.body as BlackjackRoundView).status).toBe('finished');
    expectNoRemainingDeck(first.body);
  });

  it('doubles the bet, draws one card and finishes the round', async () => {
    const account = await createAccount(app);
    const open = await startUntilPlayerTurn(app, account, MIN_BET);
    expect(open.canDouble).toBe(true);

    const doubled = await request(app.getHttpServer())
      .post('/blackjack/double')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', `e2e-bj-double-${account.userId}`)
      .expect(200);
    const round = doubled.body as BlackjackRoundView;

    expect(round.status).toBe('finished');
    expect(round.playerCards).toHaveLength(3);
    expect(round.hands[0].bet).toBe(MIN_BET * 2);
    expect(round.dealerHoleHidden).toBe(false);
    expect(round.balance).toBe(open.balance - MIN_BET + round.payout);
    expectNoRemainingDeck(round);
  });

  it('replays the same start with the same idempotency key', async () => {
    const account = await createAccount(app);
    const key = `e2e-bj-idem-${account.userId}`;

    const first = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', key)
      .send({ bet: MIN_BET })
      .expect(200);
    const second = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', key)
      .send({ bet: MIN_BET })
      .expect(200);

    expect((second.body as BlackjackRoundView).id).toBe(
      (first.body as BlackjackRoundView).id,
    );
    expect((second.body as BlackjackRoundView).balance).toBe(
      (first.body as BlackjackRoundView).balance,
    );
    expectNoRemainingDeck(first.body);

    const conflict = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', key)
      .send({ bet: MIN_BET + 10 })
      .expect(409);
    expect((conflict.body as ErrorBody).code).toBe('IDEMPOTENCY_CONFLICT');
  });

  it('rejects mutating blackjack requests without Idempotency-Key', async () => {
    const account = await createAccount(app);

    const start = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .send({ bet: MIN_BET })
      .expect(400);
    expectApiError(start.body, 'IDEMPOTENCY_KEY_REQUIRED');

    await startUntilPlayerTurn(app, account, MIN_BET);

    const hit = await request(app.getHttpServer())
      .post('/blackjack/hit')
      .set('Authorization', bearer(account.token))
      .expect(400);
    expectApiError(hit.body, 'IDEMPOTENCY_KEY_REQUIRED');

    const stand = await request(app.getHttpServer())
      .post('/blackjack/stand')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', '   ')
      .expect(400);
    expectApiError(stand.body, 'IDEMPOTENCY_KEY_REQUIRED');

    const doubled = await request(app.getHttpServer())
      .post('/blackjack/double')
      .set('Authorization', bearer(account.token))
      .expect(400);
    expectApiError(doubled.body, 'IDEMPOTENCY_KEY_REQUIRED');

    const split = await request(app.getHttpServer())
      .post('/blackjack/split')
      .set('Authorization', bearer(account.token))
      .expect(400);
    expectApiError(split.body, 'IDEMPOTENCY_KEY_REQUIRED');
  });

  it('rejects blackjack without a demo session', async () => {
    const round = await request(app.getHttpServer())
      .get('/blackjack/round')
      .expect(401);
    expect(round.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });

    const hit = await request(app.getHttpServer())
      .post('/blackjack/hit')
      .expect(401);
    expect(hit.body).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Нужен демо-вход',
    });
  });

  it('rejects a start when the wallet cannot cover the bet', async () => {
    const account = await createAccount(app);
    await setWalletBalance(app, account.userId, MIN_BET - 1);

    const response = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', `e2e-bj-funds-${account.userId}`)
      .send({ bet: MIN_BET })
      .expect(409);
    expect((response.body as ErrorBody).code).toBe('INSUFFICIENT_FUNDS');
  });

  it('rejects an invalid bet', async () => {
    const account = await createAccount(app);

    const response = await request(app.getHttpServer())
      .post('/blackjack/round')
      .set('Authorization', bearer(account.token))
      .set('Idempotency-Key', `e2e-bj-invalid-${account.userId}`)
      .send({ bet: MAX_BET + 1 })
      .expect(400);

    expect((response.body as ErrorBody).code).toBe('VALIDATION_ERROR');
  });
});
