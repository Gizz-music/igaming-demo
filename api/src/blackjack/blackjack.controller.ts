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
import { BlackjackService } from './blackjack.service';
import { StartRoundDto } from './dto/start-round.dto';

@Controller('blackjack')
@UseGuards(DemoAuthGuard)
export class BlackjackController {
  constructor(private readonly blackjackService: BlackjackService) {}

  @Get('round')
  getRound(@Req() request: DemoRequest) {
    return this.blackjackService.getCurrentRound(request.userId);
  }

  @Post('round')
  @HttpCode(HttpStatus.OK)
  startRound(
    @Req() request: DemoRequest,
    @Body() dto: StartRoundDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.blackjackService.startRound(
      request.userId,
      dto,
      idempotencyKey?.trim() || randomUUID(),
    );
  }

  @Post('hit')
  @HttpCode(HttpStatus.OK)
  hit(@Req() request: DemoRequest) {
    return this.blackjackService.hit(request.userId);
  }

  @Post('stand')
  @HttpCode(HttpStatus.OK)
  stand(@Req() request: DemoRequest) {
    return this.blackjackService.stand(request.userId);
  }
}
