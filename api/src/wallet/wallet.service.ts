import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Outbox } from '@nestjs/outbox';
import {
  DataSource,
  EntityManager,
  QueryFailedError,
  Repository,
} from 'typeorm';
import { ApiException } from '../common/api-exception';
import { LedgerEntryEntity } from '../database/entities/ledger-entry.entity';
import { UserEntity } from '../database/entities/user.entity';
import { WalletEntity } from '../database/entities/wallet.entity';
import { TopupDto } from './dto/topup.dto';
import {
  DEFAULT_TOPUP_CHIPS,
  HISTORY_LIMIT,
  STARTING_CHIPS,
} from './wallet.constants';
import { DemoAccount, WalletBalance, WalletHistory } from './wallet.types';

@Injectable()
export class WalletService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly outbox: Outbox<EntityManager>,
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    @InjectRepository(WalletEntity)
    private readonly wallets: Repository<WalletEntity>,
    @InjectRepository(LedgerEntryEntity)
    private readonly ledger: Repository<LedgerEntryEntity>,
  ) {}

  async createDemoAccount(): Promise<DemoAccount> {
    const account = await this.dataSource.transaction(async (manager) => {
      const user = await manager.save(
        manager.create(UserEntity, { displayName: 'Демо-игрок' }),
      );
      const wallet = await manager.save(
        manager.create(WalletEntity, { userId: user.id }),
      );

      await manager.save(
        manager.create(LedgerEntryEntity, {
          walletId: wallet.id,
          amount: String(STARTING_CHIPS),
          entryType: 'demo_grant',
          idempotencyKey: `demo_grant:${wallet.id}`,
        }),
      );

      await this.outbox.add(manager, {
        topic: 'wallet.granted',
        key: wallet.id,
        payload: {
          userId: user.id,
          walletId: wallet.id,
          amount: STARTING_CHIPS,
          balance: STARTING_CHIPS,
        },
      });

      return {
        userId: user.id,
        displayName: user.displayName,
        walletId: wallet.id,
        balance: STARTING_CHIPS,
      };
    });

    this.outbox.notify();
    return account;
  }

  async getAccount(userId: string): Promise<DemoAccount> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'UNAUTHORIZED',
        'Демо-сессия не найдена',
      );
    }

    const wallet = await this.requireWallet(userId);
    return {
      userId: user.id,
      displayName: user.displayName,
      walletId: wallet.id,
      balance: await this.sumBalance(wallet.id),
    };
  }

  async getBalance(userId: string): Promise<WalletBalance> {
    const wallet = await this.requireWallet(userId);
    return { balance: await this.sumBalance(wallet.id) };
  }

  async getHistory(userId: string): Promise<WalletHistory> {
    const wallet = await this.requireWallet(userId);
    const entries = await this.ledger.find({
      where: { walletId: wallet.id },
      order: { createdAt: 'DESC' },
      take: HISTORY_LIMIT,
    });

    return {
      entries: entries.map((entry) => ({
        id: entry.id,
        amount: Number(entry.amount),
        entryType: entry.entryType,
        createdAt: entry.createdAt.toISOString(),
      })),
    };
  }

  async topup(
    userId: string,
    dto: TopupDto,
    idempotencyKey: string,
  ): Promise<WalletBalance> {
    const wallet = await this.requireWallet(userId);
    const amount = dto.amount ?? DEFAULT_TOPUP_CHIPS;

    try {
      const balance = await this.dataSource.transaction(async (manager) => {
        const existing = await manager.findOne(LedgerEntryEntity, {
          where: { idempotencyKey },
        });

        if (existing) {
          this.assertSameWallet(existing.walletId, wallet.id);
          return this.sumBalance(wallet.id, manager);
        }

        await manager.save(
          manager.create(LedgerEntryEntity, {
            walletId: wallet.id,
            amount: String(amount),
            entryType: 'demo_topup',
            idempotencyKey,
          }),
        );

        const nextBalance = await this.sumBalance(wallet.id, manager);

        await this.outbox.add(manager, {
          topic: 'wallet.topped_up',
          key: wallet.id,
          payload: {
            userId,
            walletId: wallet.id,
            amount,
            balance: nextBalance,
          },
        });

        return nextBalance;
      });

      this.outbox.notify();
      return { balance };
    } catch (error) {
      if (!this.isUniqueViolation(error)) {
        throw error;
      }

      const existing = await this.ledger.findOne({ where: { idempotencyKey } });
      if (!existing) {
        throw error;
      }

      this.assertSameWallet(existing.walletId, wallet.id);
      return { balance: await this.sumBalance(wallet.id) };
    }
  }

  async lockWallet(
    manager: EntityManager,
    userId: string,
  ): Promise<WalletEntity> {
    const wallet = await manager.findOne(WalletEntity, {
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!wallet) {
      throw new ApiException(
        HttpStatus.NOT_FOUND,
        'WALLET_NOT_FOUND',
        'Кошелёк не найден',
      );
    }
    return wallet;
  }

  async readBalance(manager: EntityManager, walletId: string): Promise<number> {
    return this.sumBalance(walletId, manager);
  }

  async postGameEntry(
    manager: EntityManager,
    wallet: WalletEntity,
    chips: number,
    entryType: 'bet' | 'payout',
    idempotencyKey: string,
  ): Promise<number> {
    const existing = await manager.findOne(LedgerEntryEntity, {
      where: { idempotencyKey },
    });

    if (existing) {
      this.assertSameWallet(existing.walletId, wallet.id);
      return this.sumBalance(wallet.id, manager);
    }

    if (entryType === 'bet') {
      const balance = await this.sumBalance(wallet.id, manager);
      if (balance < chips) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'INSUFFICIENT_FUNDS',
          'Недостаточно фишек',
        );
      }
    }

    await manager.save(
      manager.create(LedgerEntryEntity, {
        walletId: wallet.id,
        amount: String(entryType === 'bet' ? -chips : chips),
        entryType,
        idempotencyKey,
      }),
    );

    return this.sumBalance(wallet.id, manager);
  }

  private async requireWallet(userId: string): Promise<WalletEntity> {
    const wallet = await this.wallets.findOne({ where: { userId } });
    if (!wallet) {
      throw new ApiException(
        HttpStatus.NOT_FOUND,
        'WALLET_NOT_FOUND',
        'Кошелёк не найден',
      );
    }
    return wallet;
  }

  private async sumBalance(
    walletId: string,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<number> {
    const raw = await manager
      .createQueryBuilder(LedgerEntryEntity, 'entry')
      .select('COALESCE(SUM(entry.amount), 0)', 'balance')
      .where('entry.walletId = :walletId', { walletId })
      .getRawOne<{ balance: string }>();

    return Number(raw?.balance ?? 0);
  }

  private assertSameWallet(entryWalletId: string, walletId: string) {
    if (entryWalletId !== walletId) {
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
