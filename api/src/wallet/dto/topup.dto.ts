import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { DEFAULT_TOPUP_CHIPS, MAX_TOPUP_CHIPS } from '../wallet.constants';

export class TopupDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_TOPUP_CHIPS)
  amount: number = DEFAULT_TOPUP_CHIPS;
}
