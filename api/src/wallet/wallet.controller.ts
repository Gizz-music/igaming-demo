import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DemoAuthGuard, type DemoRequest } from '../auth/demo-auth.guard';
import { TopupDto } from './dto/topup.dto';
import { WalletService } from './wallet.service';

@Controller('wallet')
@UseGuards(DemoAuthGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('balance')
  getBalance(@Req() request: DemoRequest) {
    return this.walletService.getBalance(request.userId);
  }

  @Get('history')
  getHistory(@Req() request: DemoRequest) {
    return this.walletService.getHistory(request.userId);
  }

  @Post('topup')
  @HttpCode(HttpStatus.OK)
  topup(
    @Req() request: DemoRequest,
    @Body() dto: TopupDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.walletService.topup(
      request.userId,
      dto,
      idempotencyKey?.trim() || randomUUID(),
    );
  }
}
