import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { MAX_BET, MIN_BET } from '../blackjack.constants';

export class StartRoundDto {
  @Type(() => Number)
  @IsInt()
  @Min(MIN_BET)
  @Max(MAX_BET)
  bet: number;
}
