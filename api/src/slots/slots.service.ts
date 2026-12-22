import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  QueryFailedError,
  Repository,
} from 'typeorm';
import { ApiException } from '../common/api-exception';
import { SlotsSpinEntity } from '../database/entities/slots-spin.entity';
import { WalletService } from '../wallet/wallet.service';
import { SpinDto } from './dto/spin.dto';
import { settleSpin, spinReels } from './slots.rules';
import type { SlotsSpinResponse, SlotsSpinView } from './slots.types';

@Injectable()
export class SlotsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly walletService: WalletService,
    @InjectRepository(SlotsSpinEntity)
    private readonly spins: Repository<SlotsSpinEntity>,
  ) {}

  async getLastSpin(userId: string): Promise<SlotsSpinResponse> {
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
    dto: SpinDto,
    idempotencyKey: string,
  ): Promise<SlotsSpinView> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const wallet = await this.walletService.lockWallet(manager, userId);
        const existing = await manager.findOne(SlotsSpinEntity, {
          where: { idempotencyKey },
        });

        if (existing) {
          return this.replay(manager, wallet.id, existing, userId, dto.bet);
        }

        const reels = spinReels();
        const settled = settleSpin(reels, dto.bet);
        const spin = manager.create(SlotsSpinEntity, {
          userId,
          bet: dto.bet,
          reels,
          result: settled.result,
          payout: settled.payout,
          idempotencyKey,
        });
        await manager.save(spin);

        let balance = await this.walletService.postGameEntry(
          manager,
          wallet,
          dto.bet,
          'bet',
          `slots:bet:${spin.id}`,
        );

        if (settled.payout > 0) {
          balance = await this.walletService.postGameEntry(
            manager,
            wallet,
            settled.payout,
            'payout',
            `slots:payout:${spin.id}`,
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

      this.assertSameUser(existing.userId, userId);
      this.assertSameBet(existing.bet, dto.bet);
      const { balance } = await this.walletService.getBalance(userId);
      return this.toView(existing, balance);
    }
  }

  private async replay(
    manager: EntityManager,
    walletId: string,
    spin: SlotsSpinEntity,
    userId: string,
    bet: number,
  ): Promise<SlotsSpinView> {
    this.assertSameUser(spin.userId, userId);
    this.assertSameBet(spin.bet, bet);
    const balance = await this.walletService.readBalance(manager, walletId);
    return this.toView(spin, balance);
  }

  private toView(spin: SlotsSpinEntity, balance: number): SlotsSpinView {
    return {
      id: spin.id,
      bet: spin.bet,
      reels: spin.reels,
      result: spin.result,
      payout: spin.payout,
      balance,
    };
  }

  private assertSameUser(spinUserId: string, userId: string) {
    if (spinUserId !== userId) {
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

  private isUniqueViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError = error.driverError as { code?: string };
    return driverError.code === '23505';
  }
}
