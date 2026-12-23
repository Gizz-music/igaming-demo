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
import { SpinDto } from './dto/spin.dto';
import { SlotsService } from './slots.service';

@Controller('slots')
@UseGuards(DemoAuthGuard)
export class SlotsController {
  constructor(private readonly slotsService: SlotsService) {}

  @Get('spin')
  getLastSpin(@Req() request: DemoRequest) {
    return this.slotsService.getLastSpin(request.userId);
  }

  @Post('spin')
  @HttpCode(HttpStatus.OK)
  spin(
    @Req() request: DemoRequest,
    @Body() dto: SpinDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.slotsService.spin(
      request.userId,
      dto,
      requireIdempotencyKey(idempotencyKey),
    );
  }
}
