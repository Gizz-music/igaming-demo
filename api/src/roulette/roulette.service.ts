import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  QueryFailedError,
  Repository,
} from 'typeorm';
import { ApiException } from '../common/api-exception';
import { RouletteSpinEntity } from '../database/entities/roulette-spin.entity';
import { WalletService } from '../wallet/wallet.service';
import { RouletteSpinDto } from './dto/spin.dto';
import { pocketColor, settleSpin, spinPocket } from './roulette.rules';
import type {
  RouletteBetKind,
  RouletteSpinResponse,
  RouletteSpinView,
} from './roulette.types';

type NormalizedBet = {
  bet: number;
  kind: RouletteBetKind;
  number: number | null;
};

@Injectable()
export class RouletteService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly walletService: WalletService,
    @InjectRepository(RouletteSpinEntity)
    private readonly spins: Repository<RouletteSpinEntity>,
  ) {}

  async getLastSpin(userId: string): Promise<RouletteSpinResponse> {
    const spin = await this.spins.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    const { balance } = await this.walletService.getBalance(userId);

    return {
      spin: spin ? this.toView(spin, balance) : null,
      balance,
    };
  }

  async spin(
    userId: string,
    dto: RouletteSpinDto,
    idempotencyKey: string,
  ): Promise<RouletteSpinView> {
    const placed = this.normalizeBet(dto);

    try {
      return await this.dataSource.transaction(async (manager) => {
        const wallet = await this.walletService.lockWallet(manager, userId);
        const existing = await manager.findOne(RouletteSpinEntity, {
          where: { idempotencyKey },
        });

        if (existing) {
          return this.replay(manager, wallet.id, existing, userId, placed);
        }

        const pocket = spinPocket();
        const settled = settleSpin(
          placed.kind,
          placed.number,
          pocket,
          placed.bet,
        );
        const spin = manager.create(RouletteSpinEntity, {
          userId,
          bet: placed.bet,
          kind: placed.kind,
          number: placed.number,
          pocket,
          result: settled.result,
          payout: settled.payout,
          idempotencyKey,
        });
        await manager.save(spin);

        let balance = await this.walletService.postGameEntry(
          manager,
          wallet,
          placed.bet,
          'bet',
          `roulette:bet:${spin.id}`,
        );

        if (settled.payout > 0) {
          balance = await this.walletService.postGameEntry(
            manager,
            wallet,
            settled.payout,
            'payout',
            `roulette:payout:${spin.id}`,
          );
        }

        return this.toView(spin, balance);
      });
    } catch (error) {
      if (!this.isUniqueViolation(error)) {
        throw error;
      }

      const existing = await this.spins.findOne({ where: { idempotencyKey } });
      if (!existing) {
        throw error;
      }

      this.assertSameBet(existing, userId, placed);
      const { balance } = await this.walletService.getBalance(userId);
      return this.toView(existing, balance);
    }
  }

  private normalizeBet(dto: RouletteSpinDto): NormalizedBet {
    if (dto.kind === 'straight') {
      return { bet: dto.bet, kind: dto.kind, number: dto.number ?? null };
    }

    return { bet: dto.bet, kind: dto.kind, number: null };
  }

  private async replay(
    manager: EntityManager,
    walletId: string,
    spin: RouletteSpinEntity,
    userId: string,
    placed: NormalizedBet,
  ): Promise<RouletteSpinView> {
    this.assertSameBet(spin, userId, placed);
    const balance = await this.walletService.readBalance(manager, walletId);
    return this.toView(spin, balance);
  }

  private toView(spin: RouletteSpinEntity, balance: number): RouletteSpinView {
    return {
      id: spin.id,
      bet: spin.bet,
      kind: spin.kind,
      number: spin.number,
      pocket: spin.pocket,
      color: pocketColor(spin.pocket),
      result: spin.result,
      payout: spin.payout,
      balance,
    };
  }

  private assertSameBet(
    spin: RouletteSpinEntity,
    userId: string,
    placed: NormalizedBet,
  ) {
    if (
      spin.userId !== userId ||
      spin.bet !== placed.bet ||
      spin.kind !== placed.kind ||
      spin.number !== placed.number
    ) {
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
