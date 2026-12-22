import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DemoAuthGuard } from '../auth/demo-auth.guard';
import { SlotsSpinEntity } from '../database/entities/slots-spin.entity';
import { WalletModule } from '../wallet/wallet.module';
import { SlotsController } from './slots.controller';
import { SlotsService } from './slots.service';

@Module({
  imports: [TypeOrmModule.forFeature([SlotsSpinEntity]), WalletModule],
  controllers: [SlotsController],
  providers: [SlotsService, DemoAuthGuard],
})
export class SlotsModule {}
