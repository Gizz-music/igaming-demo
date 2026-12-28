import { ExecutionContext, HttpStatus } from '@nestjs/common';
import { ApiException } from '../common/api-exception';
import { DemoAuthGuard } from './demo-auth.guard';
import { signDemoToken } from './demo-session-token';

const USER_ID = '2f1c0b8a-4d3e-4a21-9c77-0b6a1d2e3f40';
const TEST_SECRET = 'unit-test-session-secret';

function contextWithHeaders(headers: Record<string, string | undefined>): {
  context: ExecutionContext;
  request: { userId: string };
} {
  const request = {
    header: (name: string) => headers[name.toLowerCase()],
    userId: '',
  };

  return {
    context: {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as ExecutionContext,
    request,
  };
}

describe('DemoAuthGuard', () => {
  const guard = new DemoAuthGuard();
  const originalSecret = process.env.SESSION_SECRET;

  beforeEach(() => {
    process.env.SESSION_SECRET = TEST_SECRET;
  });

  afterAll(() => {
    if (originalSecret === undefined) {
      delete process.env.SESSION_SECRET;
    } else {
      process.env.SESSION_SECRET = originalSecret;
    }
  });

  it('accepts a valid bearer token and sets userId from the token', () => {
    const token = signDemoToken(USER_ID);
    const { context, request } = contextWithHeaders({
      authorization: `Bearer ${token}`,
    });

    expect(guard.canActivate(context)).toBe(true);
    expect(request.userId).toBe(USER_ID);
  });

  it('rejects a missing authorization header', () => {
    expect(() => guard.canActivate(contextWithHeaders({}).context)).toThrow(
      ApiException,
    );

    try {
      guard.canActivate(contextWithHeaders({}).context);
    } catch (error) {
      expect(error).toBeInstanceOf(ApiException);
      expect((error as ApiException).getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    }
  });

  it('rejects a broken bearer token', () => {
    const { context } = contextWithHeaders({
      authorization: 'Bearer not-a-valid-token',
    });

    expect(() => guard.canActivate(context)).toThrow(ApiException);
  });

  it('rejects a raw X-User-Id header', () => {
    const { context } = contextWithHeaders({
      'x-user-id': USER_ID,
    });

    expect(() => guard.canActivate(context)).toThrow(ApiException);
  });
});
