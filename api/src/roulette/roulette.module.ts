import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DemoAuthGuard } from '../auth/demo-auth.guard';
import { RouletteSpinEntity } from '../database/entities/roulette-spin.entity';
import { WalletModule } from '../wallet/wallet.module';
import { RouletteController } from './roulette.controller';
import { RouletteService } from './roulette.service';

@Module({
  imports: [TypeOrmModule.forFeature([RouletteSpinEntity]), WalletModule],
  controllers: [RouletteController],
  providers: [RouletteService, DemoAuthGuard],
})
export class RouletteModule {}
