import { DataSourceOptions } from 'typeorm';
import { LedgerEntryEntity } from './entities/ledger-entry.entity';
import { UserEntity } from './entities/user.entity';
import { WalletEntity } from './entities/wallet.entity';
import { WalletSchema1797930000000 } from './migrations/1797930000000-wallet-schema';

export function typeOrmOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    entities: [UserEntity, WalletEntity, LedgerEntryEntity],
    migrations: [WalletSchema1797930000000],
    synchronize: false,
  };
}
