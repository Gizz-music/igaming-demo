import { Injectable } from '@nestjs/common';
import { replyTo } from './consultant.rules';
import type { ConsultantAskResponse } from './consultant.types';

@Injectable()
export class ConsultantService {
  ask(question: string): ConsultantAskResponse {
    return { reply: replyTo(question) };
  }
}
