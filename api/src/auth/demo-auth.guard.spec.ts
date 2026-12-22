import { ExecutionContext, HttpStatus } from '@nestjs/common';
import { ApiException } from '../common/api-exception';
import { DemoAuthGuard } from './demo-auth.guard';

function contextWithHeader(userId?: string): ExecutionContext {
  const request = {
    header: (name: string) => (name === 'x-user-id' ? userId : undefined),
    userId: '',
  };

  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as ExecutionContext;
}

describe('DemoAuthGuard', () => {
  const guard = new DemoAuthGuard();

  it('accepts a uuid user id', () => {
    const context = contextWithHeader('2f1c0b8a-4d3e-4a21-9c77-0b6a1d2e3f40');
    expect(guard.canActivate(context)).toBe(true);
  });

  it('rejects a missing user id', () => {
    expect(() => guard.canActivate(contextWithHeader())).toThrow(ApiException);

    try {
      guard.canActivate(contextWithHeader());
    } catch (error) {
      expect(error).toBeInstanceOf(ApiException);
      expect((error as ApiException).getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    }
  });
});
