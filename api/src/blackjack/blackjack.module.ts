import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DemoAuthGuard } from '../auth/demo-auth.guard';
import { BlackjackRoundEntity } from '../database/entities/blackjack-round.entity';
import { WalletModule } from '../wallet/wallet.module';
import { BlackjackController } from './blackjack.controller';
import { BlackjackService } from './blackjack.service';

@Module({
  imports: [TypeOrmModule.forFeature([BlackjackRoundEntity]), WalletModule],
  controllers: [BlackjackController],
  providers: [BlackjackService, DemoAuthGuard],
})
export class BlackjackModule {}
