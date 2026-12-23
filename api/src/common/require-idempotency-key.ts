import { HttpStatus } from '@nestjs/common';
import { ApiException } from './api-exception';

export function requireIdempotencyKey(value?: string): string {
  const key = value?.trim() ?? '';
  if (!key) {
    throw new ApiException(
      HttpStatus.BAD_REQUEST,
      'IDEMPOTENCY_KEY_REQUIRED',
      'Нужен заголовок Idempotency-Key',
    );
  }
  return key;
}
