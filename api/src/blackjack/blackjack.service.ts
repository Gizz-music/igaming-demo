import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  QueryFailedError,
  Repository,
} from 'typeorm';
import { ApiException } from '../common/api-exception';
import { BlackjackRoundEntity } from '../database/entities/blackjack-round.entity';
import { WalletService } from '../wallet/wallet.service';
import { BLACKJACK_SCORE } from './blackjack.constants';
import {
  createDeck,
  drawCard,
  handValue,
  isBlackjack,
  isBust,
  playDealer,
  settleRound,
  shuffleDeck,
} from './blackjack.rules';
import type {
  BlackjackCard,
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
          this.assertSameUser(existingByKey.userId, userId);
          const balance = await this.walletService.readBalance(
            manager,
            wallet.id,
          );
          return this.toView(existingByKey, balance);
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
        const round = manager.create(BlackjackRoundEntity, {
          userId,
          bet: dto.bet,
          status: 'player_turn',
          playerCards: dealt.playerCards,
          dealerCards: dealt.dealerCards,
          remainingDeck: dealt.deck,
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

  async hit(userId: string): Promise<BlackjackRoundView> {
    return this.dataSource.transaction(async (manager) => {
      const wallet = await this.walletService.lockWallet(manager, userId);
      const round = await this.requireActiveRound(manager, userId);
      const drawn = drawCard(round.remainingDeck);

      round.playerCards = [...round.playerCards, drawn.card];
      round.remainingDeck = drawn.deck;

      let balance: number;
      if (
        isBust(round.playerCards) ||
        handValue(round.playerCards) === BLACKJACK_SCORE
      ) {
        balance = await this.finishRound(manager, wallet, round);
      } else {
        await manager.save(round);
        balance = await this.walletService.readBalance(manager, wallet.id);
      }

      return this.toView(round, balance);
    });
  }

  async stand(userId: string): Promise<BlackjackRoundView> {
    return this.dataSource.transaction(async (manager) => {
      const wallet = await this.walletService.lockWallet(manager, userId);
      const round = await this.requireActiveRound(manager, userId);
      const balance = await this.finishRound(manager, wallet, round);
      return this.toView(round, balance);
    });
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
    if (!isBust(round.playerCards) && !isBlackjack(round.playerCards)) {
      const played = playDealer(round.dealerCards, round.remainingDeck);
      round.dealerCards = played.dealerCards;
      round.remainingDeck = played.deck;
    }

    const settled = settleRound(
      round.playerCards,
      round.dealerCards,
      round.bet,
    );
    round.status = 'finished';
    round.result = settled.result;
    round.payout = settled.payout;
    await manager.save(round);

    if (settled.payout > 0) {
      return this.walletService.postGameEntry(
        manager,
        wallet,
        settled.payout,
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

  private toView(
    round: BlackjackRoundEntity,
    balance: number,
  ): BlackjackRoundView {
    const holeHidden = round.status === 'player_turn';
    const dealerCards = holeHidden
      ? round.dealerCards.slice(0, 1)
      : round.dealerCards;

    return {
      id: round.id,
      bet: round.bet,
      status: round.status,
      playerCards: round.playerCards,
      dealerCards,
      dealerHoleHidden: holeHidden,
      playerScore: handValue(round.playerCards),
      dealerScore: handValue(dealerCards),
      result: round.result,
      payout: round.payout,
      balance,
    };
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

  private isUniqueViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError = error.driverError as { code?: string };
    return driverError.code === '23505';
  }
}
