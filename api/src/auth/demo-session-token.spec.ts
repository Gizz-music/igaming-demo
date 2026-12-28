import jwt from 'jsonwebtoken';
import {
  assertSessionSecret,
  signDemoToken,
  verifyDemoToken,
} from './demo-session-token';

const USER_ID = '2f1c0b8a-4d3e-4a21-9c77-0b6a1d2e3f40';
const TEST_SECRET = 'unit-test-session-secret';

describe('demo session token', () => {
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

  it('signs a token that verifies to the same user id', () => {
    const token = signDemoToken(USER_ID);

    expect(verifyDemoToken(token)).toBe(USER_ID);
  });

  it('rejects a tampered token', () => {
    const token = signDemoToken(USER_ID);

    expect(verifyDemoToken(`${token}x`)).toBeNull();
  });

  it('rejects an expired token', () => {
    const token = jwt.sign({ userId: USER_ID }, TEST_SECRET, {
      expiresIn: -10,
      algorithm: 'HS256',
    });

    expect(verifyDemoToken(token)).toBeNull();
  });

  it('rejects a token signed with a different algorithm', () => {
    const token = jwt.sign({ userId: USER_ID }, TEST_SECRET, {
      expiresIn: 60,
      algorithm: 'HS384',
    });

    expect(verifyDemoToken(token)).toBeNull();
  });

  it('refuses to sign when SESSION_SECRET is missing', () => {
    delete process.env.SESSION_SECRET;

    expect(() => assertSessionSecret()).toThrow(
      'SESSION_SECRET is not configured',
    );
    expect(() => signDemoToken(USER_ID)).toThrow(
      'SESSION_SECRET is not configured',
    );
  });

  it('refuses to sign when SESSION_SECRET is empty', () => {
    process.env.SESSION_SECRET = '   ';

    expect(() => assertSessionSecret()).toThrow(
      'SESSION_SECRET is not configured',
    );
    expect(() => signDemoToken(USER_ID)).toThrow(
      'SESSION_SECRET is not configured',
    );
  });

  it('refuses to verify when SESSION_SECRET is missing', () => {
    const token = signDemoToken(USER_ID);
    delete process.env.SESSION_SECRET;

    expect(verifyDemoToken(token)).toBeNull();
  });

  it('refuses to verify when SESSION_SECRET is empty', () => {
    const token = signDemoToken(USER_ID);
    process.env.SESSION_SECRET = '';

    expect(verifyDemoToken(token)).toBeNull();
  });
});
