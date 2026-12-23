import { DataSourceOptions } from 'typeorm';
import { BlackjackActionEntity } from './entities/blackjack-action.entity';
import { BlackjackRoundEntity } from './entities/blackjack-round.entity';
import { LedgerEntryEntity } from './entities/ledger-entry.entity';
import { RouletteSpinEntity } from './entities/roulette-spin.entity';
import { SlotsSpinEntity } from './entities/slots-spin.entity';
import { UserEntity } from './entities/user.entity';
import { WalletEntity } from './entities/wallet.entity';
import { BlackjackHandsActions1797932000000 } from './migrations/1797932000000-blackjack-hands-actions';
import { BlackjackSchema1797931000000 } from './migrations/1797931000000-blackjack-schema';
import { SlotsSchema1797933000000 } from './migrations/1797933000000-slots-schema';
import { RouletteSchema1797934000000 } from './migrations/1797934000000-roulette-schema';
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
      BlackjackActionEntity,
      SlotsSpinEntity,
      RouletteSpinEntity,
    ],
    migrations: [
      WalletSchema1797930000000,
      BlackjackSchema1797931000000,
      BlackjackHandsActions1797932000000,
      SlotsSchema1797933000000,
      RouletteSchema1797934000000,
    ],
    synchronize: false,
  };
}
