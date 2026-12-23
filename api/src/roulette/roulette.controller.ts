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
import { DemoAuthGuard, type DemoRequest } from '../auth/demo-auth.guard';
import { requireIdempotencyKey } from '../common/require-idempotency-key';
import { RouletteSpinDto } from './dto/spin.dto';
import { RouletteService } from './roulette.service';

@Controller('roulette')
@UseGuards(DemoAuthGuard)
export class RouletteController {
  constructor(private readonly rouletteService: RouletteService) {}

  @Get('spin')
  getLastSpin(@Req() request: DemoRequest) {
    return this.rouletteService.getLastSpin(request.userId);
  }

  @Post('spin')
  @HttpCode(HttpStatus.OK)
  spin(
    @Req() request: DemoRequest,
    @Body() dto: RouletteSpinDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.rouletteService.spin(
      request.userId,
      dto,
      requireIdempotencyKey(idempotencyKey),
    );
  }
}
