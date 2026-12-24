import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { BlackjackService } from '../src/blackjack/blackjack.service';
import { createDeck } from '../src/blackjack/blackjack.rules';
import type { BlackjackCard } from '../src/blackjack/blackjack.types';
import { STARTING_CHIPS } from '../src/wallet/wallet.constants';
import { WalletService } from '../src/wallet/wallet.service';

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

describe('BlackjackService split', () => {
  let app: INestApplication;
  let blackjackService: BlackjackService;
  let walletService: WalletService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    blackjackService = app.get(BlackjackService);
    walletService = app.get(WalletService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    shuffleDeckMock.mockReset();
  });

  it('takes a second bet and deals two hands after a pair split', async () => {
    const account = await walletService.createDemoAccount();
    shuffleDeckMock.mockReturnValue(
      stackedDeck([
        card('8', 'hearts'),
        card('10', 'clubs'),
        card('8', 'diamonds'),
        card('9', 'clubs'),
        card('2', 'hearts'),
        card('3', 'hearts'),
      ]),
    );

    const started = await blackjackService.startRound(
      account.userId,
      { bet: 50 },
      `split-pair-start-${account.userId}`,
    );
    expect(started.canSplit).toBe(true);
    expect(started.balance).toBe(STARTING_CHIPS - 50);
    expect(started).not.toHaveProperty('remainingDeck');

    const split = await blackjackService.split(
      account.userId,
      `split-pair-${account.userId}`,
    );

    expect(split.hands).toHaveLength(2);
    expect(split.hands[0]).toMatchObject({
      cards: [card('8', 'hearts'), card('2', 'hearts')],
      bet: 50,
      status: 'playing',
    });
    expect(split.hands[1]).toMatchObject({
      cards: [card('8', 'diamonds'), card('3', 'hearts')],
      bet: 50,
      status: 'playing',
    });
    expect(split.activeHandIndex).toBe(0);
    expect(split.status).toBe('player_turn');
    expect(split.dealerHoleHidden).toBe(true);
    expect(split.dealerCards).toHaveLength(1);
    expect(split.balance).toBe(STARTING_CHIPS - 100);
    expect(split.canSplit).toBe(false);
    expect(split).not.toHaveProperty('remainingDeck');

    const stoodFirst = await blackjackService.stand(
      account.userId,
      `split-pair-stand-1-${account.userId}`,
    );
    expect(stoodFirst.status).toBe('player_turn');
    expect(stoodFirst.activeHandIndex).toBe(1);
    expect(stoodFirst.dealerHoleHidden).toBe(true);
    expect(stoodFirst.hands[0].status).toBe('stood');
    expect(stoodFirst.hands[1].status).toBe('playing');
    expect(stoodFirst).not.toHaveProperty('remainingDeck');

    const finished = await blackjackService.stand(
      account.userId,
      `split-pair-stand-2-${account.userId}`,
    );
    expect(finished.status).toBe('finished');
    expect(finished.dealerHoleHidden).toBe(false);
    expect(finished.dealerCards).toEqual([
      card('10', 'clubs'),
      card('9', 'clubs'),
    ]);
    expect(finished.hands[0].result).toBe('dealer_win');
    expect(finished.hands[1].result).toBe('dealer_win');
    expect(finished.payout).toBe(0);
    expect(finished.balance).toBe(STARTING_CHIPS - 100);
    expect(finished).not.toHaveProperty('remainingDeck');
  });

  it('splits aces, stands both hands and finishes the round', async () => {
    const account = await walletService.createDemoAccount();
    shuffleDeckMock.mockReturnValue(
      stackedDeck([
        card('A', 'hearts'),
        card('10', 'clubs'),
        card('A', 'diamonds'),
        card('9', 'clubs'),
        card('K', 'hearts'),
        card('9', 'hearts'),
      ]),
    );

    const started = await blackjackService.startRound(
      account.userId,
      { bet: 50 },
      `split-aces-start-${account.userId}`,
    );
    expect(started.canSplit).toBe(true);
    expect(started.playerScore).toBe(12);

    const split = await blackjackService.split(
      account.userId,
      `split-aces-${account.userId}`,
    );

    expect(split.hands).toHaveLength(2);
    expect(split.hands[0].cards).toEqual([
      card('A', 'hearts'),
      card('K', 'hearts'),
    ]);
    expect(split.hands[1].cards).toEqual([
      card('A', 'diamonds'),
      card('9', 'hearts'),
    ]);
    expect(split.hands[0].bet).toBe(50);
    expect(split.hands[1].bet).toBe(50);
    expect(split.status).toBe('finished');
    expect(split.dealerHoleHidden).toBe(false);
    expect(split.dealerCards).toEqual([
      card('10', 'clubs'),
      card('9', 'clubs'),
    ]);
    expect(split.hands[0].result).toBe('player_win');
    expect(split.hands[1].result).toBe('player_win');
    expect(split.payout).toBe(200);
    expect(split.balance).toBe(STARTING_CHIPS - 100 + 200);
    expect(split).not.toHaveProperty('remainingDeck');
  });
});
