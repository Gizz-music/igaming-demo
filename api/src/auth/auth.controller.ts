import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { WalletService } from '../wallet/wallet.service';
import type { DemoSession } from '../wallet/wallet.types';
import { DemoAuthGuard, type DemoRequest } from './demo-auth.guard';
import { assertSessionSecret, signDemoToken } from './demo-session-token';

@Controller('auth')
export class AuthController {
  constructor(private readonly walletService: WalletService) {}

  @Post('demo')
  @HttpCode(HttpStatus.CREATED)
  async createDemo(): Promise<DemoSession> {
    assertSessionSecret();
    const account = await this.walletService.createDemoAccount();
    return {
      ...account,
      token: signDemoToken(account.userId),
    };
  }

  @Get('me')
  @UseGuards(DemoAuthGuard)
  me(@Req() request: DemoRequest) {
    return this.walletService.getAccount(request.userId);
  }
}
