import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiException } from '../common/api-exception';
import { verifyDemoToken } from './demo-session-token';

export type DemoRequest = Request & { userId: string };

@Injectable()
export class DemoAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<DemoRequest>();
    const token = readBearerToken(request.header('authorization'));
    const userId = token ? verifyDemoToken(token) : null;

    if (!userId) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'UNAUTHORIZED',
        'Нужен демо-вход',
      );
    }

    request.userId = userId;
    return true;
  }
}

function readBearerToken(header: string | undefined): string | undefined {
  if (!header) {
    return undefined;
  }

  const [scheme, token, extra] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token || extra) {
    return undefined;
  }

  return token;
}
