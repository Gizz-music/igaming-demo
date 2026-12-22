import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  QueryFailedError,
  Repository,
} from 'typeorm';
import { ApiException } from '../common/api-exception';
import { BlackjackActionEntity } from '../database/entities/blackjack-action.entity';
import { BlackjackRoundEntity } from '../database/entities/blackjack-round.entity';
import { WalletService } from '../wallet/wallet.service';
import { BLACKJACK_SCORE } from './blackjack.constants';
import {
  canDoubleHand,
  canSplitHand,
  createDeck,
  drawCard,
  handValue,
  isBlackjack,
  isBust,
  playDealer,
  settleHands,
  shouldPlayDealer,
  shuffleDeck,
  summarizeHands,
} from './blackjack.rules';
import type {
  BlackjackActionType,
  BlackjackCard,
  BlackjackHand,
  BlackjackRoundResponse,
  BlackjackRoundView,
} from './blackjack.types';
import { StartRoundDto } from './dto/start-round.dto';

@Injectable()
export class BlackjackService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly walletService: WalletService,
    @InjectRepository(BlackjackRoundEntity)
    private readonly rounds: Repository<BlackjackRoundEntity>,
    @InjectRepository(BlackjackActionEntity)
    private readonly actions: Repository<BlackjackActionEntity>,
  ) {}

  async getCurrentRound(userId: string): Promise<BlackjackRoundResponse> {
    const round = await this.rounds.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });

    if (!round) {
      return { round: null };
    }

    const { balance } = await this.walletService.getBalance(userId);
    return { round: this.toView(round, balance) };
  }

  async startRound(
    userId: string,
    dto: StartRoundDto,
    idempotencyKey: string,
  ): Promise<BlackjackRoundView> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const wallet = await this.walletService.lockWallet(manager, userId);
        const existingByKey = await manager.findOne(BlackjackRoundEntity, {
          where: { startIdempotencyKey: idempotencyKey },
        });

        if (existingByKey) {
          return this.replayStart(
            manager,
            wallet.id,
            existingByKey,
            userId,
            dto,
          );
        }

        const active = await manager.findOne(BlackjackRoundEntity, {
          where: { userId, status: 'player_turn' },
        });
        if (active) {
          throw new ApiException(
            HttpStatus.CONFLICT,
            'ROUND_ALREADY_ACTIVE',
            'Сначала завершите текущий раунд',
          );
        }

        const dealt = this.deal();
        const hands: BlackjackHand[] = [
          {
            cards: dealt.playerCards,
            bet: dto.bet,
            status: 'playing',
            fromSplit: false,
            result: null,
            payout: 0,
          },
        ];
        const round = manager.create(BlackjackRoundEntity, {
          userId,
          bet: dto.bet,
          status: 'player_turn',
          playerCards: dealt.playerCards,
          dealerCards: dealt.dealerCards,
          remainingDeck: dealt.deck,
          hands,
          activeHandIndex: 0,
          fromSplit: false,
          result: null,
          payout: 0,
          startIdempotencyKey: idempotencyKey,
        });

        await manager.save(round);
        let balance = await this.walletService.postGameEntry(
          manager,
          wallet,
          dto.bet,
          'bet',
          `blackjack:bet:${round.id}`,
        );

        if (isBlackjack(round.playerCards) || isBlackjack(round.dealerCards)) {
          balance = await this.finishRound(manager, wallet, round);
        }

        return this.toView(round, balance);
      });
    } catch (error) {
      if (!this.isUniqueViolation(error)) {
        throw error;
      }

      const existing = await this.rounds.findOne({
        where: { startIdempotencyKey: idempotencyKey },
      });
      if (existing) {
        this.assertSameUser(existing.userId, userId);
        this.assertSameBet(existing.bet, dto.bet);
        const { balance } = await this.walletService.getBalance(userId);
        return this.toView(existing, balance);
      }

      throw new ApiException(
        HttpStatus.CONFLICT,
        'ROUND_ALREADY_ACTIVE',
        'Сначала завершите текущий раунд',
      );
    }
  }

  hit(userId: string, idempotencyKey: string): Promise<BlackjackRoundView> {
    return this.runAction(
      userId,
      'hit',
      idempotencyKey,
      (manager, wallet, round) => this.applyHit(manager, wallet, round),
    );
  }

  stand(userId: string, idempotencyKey: string): Promise<BlackjackRoundView> {
    return this.runAction(
      userId,
      'stand',
      idempotencyKey,
      (manager, wallet, round) => this.applyStand(manager, wallet, round),
    );
  }

  double(userId: string, idempotencyKey: string): Promise<BlackjackRoundView> {
    return this.runAction(
      userId,
      'double',
      idempotencyKey,
      (manager, wallet, round) => this.applyDouble(manager, wallet, round),
    );
  }

  split(userId: string, idempotencyKey: string): Promise<BlackjackRoundView> {
    return this.runAction(
      userId,
      'split',
      idempotencyKey,
      (manager, wallet, round) => this.applySplit(manager, wallet, round),
    );
  }

  private async runAction(
    userId: string,
    action: BlackjackActionType,
    idempotencyKey: string,
    apply: (
      manager: EntityManager,
      wallet: Awaited<ReturnType<WalletService['lockWallet']>>,
      round: BlackjackRoundEntity,
    ) => Promise<number>,
  ): Promise<BlackjackRoundView> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const wallet = await this.walletService.lockWallet(manager, userId);
        const replay = await this.findActionReplay(
          manager,
          userId,
          action,
          idempotencyKey,
        );
        if (replay) {
          return replay;
        }

        const round = await this.requireActiveRound(manager, userId);
        const balance = await apply(manager, wallet, round);
        const view = this.toView(round, balance);

        await manager.save(
          manager.create(BlackjackActionEntity, {
            userId,
            roundId: round.id,
            action,
            idempotencyKey,
            response: view,
          }),
        );

        return view;
      });
    } catch (error) {
      if (!this.isUniqueViolation(error)) {
        throw error;
      }

      const existing = await this.actions.findOne({
        where: { idempotencyKey },
      });
      if (!existing) {
        throw error;
      }

      this.assertSameUser(existing.userId, userId);
      this.assertSameAction(existing.action, action);
      return existing.response;
    }
  }

  private async applyHit(
    manager: EntityManager,
    wallet: Awaited<ReturnType<WalletService['lockWallet']>>,
    round: BlackjackRoundEntity,
  ): Promise<number> {
    const hand = this.currentHand(round);
    const drawn = drawCard(round.remainingDeck);
    hand.cards = [...hand.cards, drawn.card];
    round.remainingDeck = drawn.deck;
    this.syncPlayerCards(round);

    if (isBust(hand.cards) || handValue(hand.cards) === BLACKJACK_SCORE) {
      hand.status = isBust(hand.cards) ? 'busted' : 'stood';
      return this.advanceOrFinish(manager, wallet, round);
    }

    await manager.save(round);
    return this.walletService.readBalance(manager, wallet.id);
  }

  private async applyStand(
    manager: EntityManager,
    wallet: Awaited<ReturnType<WalletService['lockWallet']>>,
    round: BlackjackRoundEntity,
  ): Promise<number> {
    this.currentHand(round).status = 'stood';
    return this.advanceOrFinish(manager, wallet, round);
  }

  private async applyDouble(
    manager: EntityManager,
    wallet: Awaited<ReturnType<WalletService['lockWallet']>>,
    round: BlackjackRoundEntity,
  ): Promise<number> {
    const hand = this.currentHand(round);
    if (!canDoubleHand(hand, round.fromSplit)) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'ACTION_NOT_ALLOWED',
        'Double сейчас недоступен',
      );
    }

    await this.walletService.postGameEntry(
      manager,
      wallet,
      hand.bet,
      'bet',
      `blackjack:double:${round.id}`,
    );

    hand.bet *= 2;
    const drawn = drawCard(round.remainingDeck);
    hand.cards = [...hand.cards, drawn.card];
    round.remainingDeck = drawn.deck;
    hand.status = isBust(hand.cards) ? 'busted' : 'stood';
    this.syncPlayerCards(round);
    return this.finishRound(manager, wallet, round);
  }

  private async applySplit(
    manager: EntityManager,
    wallet: Awaited<ReturnType<WalletService['lockWallet']>>,
    round: BlackjackRoundEntity,
  ): Promise<number> {
    const hand = this.currentHand(round);
    if (!canSplitHand(hand, round.hands.length, round.fromSplit)) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'ACTION_NOT_ALLOWED',
        'Split сейчас недоступен',
      );
    }

    await this.walletService.postGameEntry(
      manager,
      wallet,
      hand.bet,
      'bet',
      `blackjack:split:${round.id}`,
    );

    const [first, second] = hand.cards;
    let deck = round.remainingDeck;
    const firstDraw = drawCard(deck);
    deck = firstDraw.deck;
    const secondDraw = drawCard(deck);
    deck = secondDraw.deck;

    const splitAces = first.rank === 'A';
    round.hands = [
      {
        cards: [first, firstDraw.card],
        bet: hand.bet,
        status: splitAces ? 'stood' : 'playing',
        fromSplit: true,
        result: null,
        payout: 0,
      },
      {
        cards: [second, secondDraw.card],
        bet: hand.bet,
        status: splitAces ? 'stood' : 'playing',
        fromSplit: true,
        result: null,
        payout: 0,
      },
    ];
    round.fromSplit = true;
    round.remainingDeck = deck;
    round.activeHandIndex = 0;
    this.syncPlayerCards(round);

    if (splitAces) {
      return this.finishRound(manager, wallet, round);
    }

    if (
      isBust(round.hands[0].cards) ||
      handValue(round.hands[0].cards) === BLACKJACK_SCORE
    ) {
      round.hands[0].status = isBust(round.hands[0].cards) ? 'busted' : 'stood';
      return this.advanceOrFinish(manager, wallet, round);
    }

    await manager.save(round);
    return this.walletService.readBalance(manager, wallet.id);
  }

  private async advanceOrFinish(
    manager: EntityManager,
    wallet: Awaited<ReturnType<WalletService['lockWallet']>>,
    round: BlackjackRoundEntity,
  ): Promise<number> {
    const nextIndex = round.hands.findIndex(
      (hand, index) =>
        index > round.activeHandIndex && hand.status === 'playing',
    );

    if (nextIndex === -1) {
      return this.finishRound(manager, wallet, round);
    }

    round.activeHandIndex = nextIndex;
    const nextHand = round.hands[nextIndex];
    if (
      isBust(nextHand.cards) ||
      handValue(nextHand.cards) === BLACKJACK_SCORE
    ) {
      nextHand.status = isBust(nextHand.cards) ? 'busted' : 'stood';
      this.syncPlayerCards(round);
      return this.advanceOrFinish(manager, wallet, round);
    }

    this.syncPlayerCards(round);
    await manager.save(round);
    return this.walletService.readBalance(manager, wallet.id);
  }

  private deal(): {
    playerCards: BlackjackCard[];
    dealerCards: BlackjackCard[];
    deck: BlackjackCard[];
  } {
    let deck = shuffleDeck(createDeck());
    const playerCards: BlackjackCard[] = [];
    const dealerCards: BlackjackCard[] = [];

    for (let index = 0; index < 2; index += 1) {
      const playerDraw = drawCard(deck);
      playerCards.push(playerDraw.card);
      deck = playerDraw.deck;

      const dealerDraw = drawCard(deck);
      dealerCards.push(dealerDraw.card);
      deck = dealerDraw.deck;
    }

    return { playerCards, dealerCards, deck };
  }

  private async finishRound(
    manager: EntityManager,
    wallet: Awaited<ReturnType<WalletService['lockWallet']>>,
    round: BlackjackRoundEntity,
  ): Promise<number> {
    if (shouldPlayDealer(round.hands)) {
      const played = playDealer(round.dealerCards, round.remainingDeck);
      round.dealerCards = played.dealerCards;
      round.remainingDeck = played.deck;
    }

    round.hands = settleHands(round.hands, round.dealerCards);
    const summary = summarizeHands(round.hands);
    round.status = 'finished';
    round.result = summary.result;
    round.payout = summary.payout;
    this.syncPlayerCards(round);
    await manager.save(round);

    if (summary.payout > 0) {
      return this.walletService.postGameEntry(
        manager,
        wallet,
        summary.payout,
        'payout',
        `blackjack:payout:${round.id}`,
      );
    }

    return this.walletService.readBalance(manager, wallet.id);
  }

  private async requireActiveRound(
    manager: EntityManager,
    userId: string,
  ): Promise<BlackjackRoundEntity> {
    const round = await manager.findOne(BlackjackRoundEntity, {
      where: { userId, status: 'player_turn' },
      lock: { mode: 'pessimistic_write' },
    });

    if (!round) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'NO_ACTIVE_ROUND',
        'Нет активного раунда',
      );
    }

    return round;
  }

  private currentHand(round: BlackjackRoundEntity): BlackjackHand {
    const hand = round.hands[round.activeHandIndex];
    if (!hand || hand.status !== 'playing') {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'NO_ACTIVE_ROUND',
        'Нет активного раунда',
      );
    }
    return hand;
  }

  private syncPlayerCards(round: BlackjackRoundEntity) {
    const hand =
      round.hands[round.activeHandIndex] ?? round.hands[round.hands.length - 1];
    round.playerCards = hand?.cards ?? [];
  }

  private toView(
    round: BlackjackRoundEntity,
    balance: number,
  ): BlackjackRoundView {
    const holeHidden = round.status === 'player_turn';
    const dealerCards = holeHidden
      ? round.dealerCards.slice(0, 1)
      : round.dealerCards;
    const activeHand =
      round.hands[round.activeHandIndex] ?? round.hands[0] ?? null;
    const playing = round.status === 'player_turn' && activeHand !== null;

    return {
      id: round.id,
      bet: round.bet,
      status: round.status,
      playerCards: activeHand?.cards ?? round.playerCards,
      dealerCards,
      dealerHoleHidden: holeHidden,
      playerScore: handValue(activeHand?.cards ?? round.playerCards),
      dealerScore: handValue(dealerCards),
      hands: round.hands.map((hand) => ({
        cards: hand.cards,
        bet: hand.bet,
        status: hand.status,
        score: handValue(hand.cards),
        result: hand.result,
        payout: hand.payout,
      })),
      activeHandIndex: round.activeHandIndex,
      canHit: playing && activeHand.status === 'playing',
      canStand: playing && activeHand.status === 'playing',
      canDouble:
        playing &&
        canDoubleHand(activeHand, round.fromSplit) &&
        balance >= activeHand.bet,
      canSplit:
        playing &&
        canSplitHand(activeHand, round.hands.length, round.fromSplit) &&
        balance >= activeHand.bet,
      result: round.result,
      payout: round.payout,
      balance,
    };
  }

  private async replayStart(
    manager: EntityManager,
    walletId: string,
    round: BlackjackRoundEntity,
    userId: string,
    dto: StartRoundDto,
  ): Promise<BlackjackRoundView> {
    this.assertSameUser(round.userId, userId);
    this.assertSameBet(round.bet, dto.bet);
    const balance = await this.walletService.readBalance(manager, walletId);
    return this.toView(round, balance);
  }

  private async findActionReplay(
    manager: EntityManager,
    userId: string,
    action: BlackjackActionType,
    idempotencyKey: string,
  ): Promise<BlackjackRoundView | null> {
    const existing = await manager.findOne(BlackjackActionEntity, {
      where: { idempotencyKey },
    });
    if (!existing) {
      return null;
    }

    this.assertSameUser(existing.userId, userId);
    this.assertSameAction(existing.action, action);
    return existing.response;
  }

  private assertSameUser(roundUserId: string, userId: string) {
    if (roundUserId !== userId) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'IDEMPOTENCY_CONFLICT',
        'Ключ идемпотентности уже использован',
      );
    }
  }

  private assertSameBet(existingBet: number, bet: number) {
    if (existingBet !== bet) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'IDEMPOTENCY_CONFLICT',
        'Ключ идемпотентности уже использован',
      );
    }
  }

  private assertSameAction(
    existingAction: BlackjackActionType,
    action: BlackjackActionType,
  ) {
    if (existingAction !== action) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'IDEMPOTENCY_CONFLICT',
        'Ключ идемпотентности уже использован',
      );
    }
  }

  private isUniqueViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError = error.driverError as { code?: string };
    return driverError.code === '23505';
  }
}
