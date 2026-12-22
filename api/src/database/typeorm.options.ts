import { DataSourceOptions } from 'typeorm';
import { BlackjackRoundEntity } from './entities/blackjack-round.entity';
import { LedgerEntryEntity } from './entities/ledger-entry.entity';
import { UserEntity } from './entities/user.entity';
import { WalletEntity } from './entities/wallet.entity';
import { BlackjackSchema1797931000000 } from './migrations/1797931000000-blackjack-schema';
import { WalletSchema1797930000000 } from './migrations/1797930000000-wallet-schema';

export function typeOrmOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    entities: [
      UserEntity,
      WalletEntity,
      LedgerEntryEntity,
      BlackjackRoundEntity,
    ],
    migrations: [WalletSchema1797930000000, BlackjackSchema1797931000000],
    synchronize: false,
  };
}
