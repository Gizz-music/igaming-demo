import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DemoAuthGuard } from '../auth/demo-auth.guard';
import { LedgerEntryEntity } from '../database/entities/ledger-entry.entity';
import { UserEntity } from '../database/entities/user.entity';
import { WalletEntity } from '../database/entities/wallet.entity';
import { WalletController } from './wallet.controller';
import { WalletEvents } from './wallet.events';
import { WalletService } from './wallet.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, WalletEntity, LedgerEntryEntity]),
  ],
  controllers: [WalletController],
  providers: [WalletService, WalletEvents, DemoAuthGuard],
  exports: [WalletService],
})
export class WalletModule {}
