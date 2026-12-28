import jwt from 'jsonwebtoken';

const TOKEN_TTL_SECONDS = 24 * 60 * 60;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type DemoTokenPayload = {
  userId: string;
};

function readSessionSecret(): string | undefined {
  const secret = process.env.SESSION_SECRET;
  if (typeof secret !== 'string' || secret.trim() === '') {
    return undefined;
  }

  return secret;
}

function requireSessionSecret(): string {
  const secret = readSessionSecret();
  if (!secret) {
    throw new Error('SESSION_SECRET is not configured');
  }

  return secret;
}

export function assertSessionSecret(): void {
  requireSessionSecret();
}

export function signDemoToken(userId: string): string {
  return jwt.sign(
    { userId } satisfies DemoTokenPayload,
    requireSessionSecret(),
    {
      expiresIn: TOKEN_TTL_SECONDS,
      algorithm: 'HS256',
    },
  );
}

export function verifyDemoToken(token: string): string | null {
  const secret = readSessionSecret();
  if (!secret) {
    return null;
  }

  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('userId' in payload) ||
      typeof payload.userId !== 'string' ||
      !UUID_PATTERN.test(payload.userId)
    ) {
      return null;
    }

    return payload.userId;
  } catch {
    return null;
  }
}
