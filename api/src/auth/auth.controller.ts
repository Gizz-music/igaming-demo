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
import { DemoAuthGuard, type DemoRequest } from './demo-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly walletService: WalletService) {}

  @Post('demo')
  @HttpCode(HttpStatus.CREATED)
  createDemo() {
    return this.walletService.createDemoAccount();
  }

  @Get('me')
  @UseGuards(DemoAuthGuard)
  me(@Req() request: DemoRequest) {
    return this.walletService.getAccount(request.userId);
  }
}
