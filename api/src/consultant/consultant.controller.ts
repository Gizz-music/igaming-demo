import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ConsultantService } from './consultant.service';
import { AskDto } from './dto/ask.dto';

@Controller('consultant')
export class ConsultantController {
  constructor(private readonly consultantService: ConsultantService) {}

  @Post('ask')
  @HttpCode(HttpStatus.OK)
  ask(@Body() dto: AskDto) {
    return this.consultantService.ask(dto.question);
  }
}
