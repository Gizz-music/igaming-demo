import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { LedgerEntryEntity } from '../src/database/entities/ledger-entry.entity';
import { WalletEntity } from '../src/database/entities/wallet.entity';

export async function setWalletBalance(
  app: INestApplication,
  userId: string,
  targetBalance: number,
): Promise<void> {
  const dataSource = app.get(DataSource);
  const wallet = await dataSource.getRepository(WalletEntity).findOneByOrFail({
    userId,
  });
  const raw = await dataSource
    .getRepository(LedgerEntryEntity)
    .createQueryBuilder('entry')
    .select('COALESCE(SUM(entry.amount), 0)', 'balance')
    .where('entry.walletId = :walletId', { walletId: wallet.id })
    .getRawOne<{ balance: string }>();
  const current = Number(raw?.balance ?? 0);
  const delta = targetBalance - current;

  if (delta === 0) {
    return;
  }

  await dataSource.getRepository(LedgerEntryEntity).save({
    walletId: wallet.id,
    amount: String(delta),
    entryType: delta < 0 ? 'bet' : 'payout',
    idempotencyKey: `e2e-set-balance:${userId}:${targetBalance}:${Date.now()}`,
  });
}
