import { Module } from '@nestjs/common';
import { WalletModule } from '../wallet/wallet.module';
import { AuthController } from './auth.controller';
import { DemoAuthGuard } from './demo-auth.guard';

@Module({
  imports: [WalletModule],
  controllers: [AuthController],
  providers: [DemoAuthGuard],
})
export class AuthModule {}
