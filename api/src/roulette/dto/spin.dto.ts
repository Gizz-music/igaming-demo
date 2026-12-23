import { Type } from 'class-transformer';
import { IsIn, IsInt, Max, Min, ValidateIf } from 'class-validator';
import {
  MAX_BET,
  MAX_POCKET,
  MIN_BET,
  MIN_POCKET,
  ROULETTE_BET_KINDS,
} from '../roulette.constants';
import type { RouletteBetKind } from '../roulette.types';

export class RouletteSpinDto {
  @Type(() => Number)
  @IsInt()
  @Min(MIN_BET)
  @Max(MAX_BET)
  bet: number;

  @IsIn(ROULETTE_BET_KINDS)
  kind: RouletteBetKind;

  @ValidateIf((dto: RouletteSpinDto) => dto.kind === 'straight')
  @Type(() => Number)
  @IsInt()
  @Min(MIN_POCKET)
  @Max(MAX_POCKET)
  number?: number;
}
