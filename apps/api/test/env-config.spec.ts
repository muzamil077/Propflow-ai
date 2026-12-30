import type { ConfigService } from '@nestjs/config';
import {
  parseTrustProxy,
  resolveCorsOrigins,
  resolveJwtSecret,
  validateEnv,
} from '../src/common/config/env';

const BASE_ENV = { DATABASE_URL: 'postgresql://user:pass@localhost:5432/propflow' };

function configReader(values: Record<string, string | undefined>): Pick<ConfigService, 'get'> {
  return {
    get: jest.fn((key: string) => values[key]),
  } as unknown as Pick<ConfigService, 'get'>;
}

describe('environment validation', () => {
  it('fills safe development defaults', () => {
    const env = validateEnv(BASE_ENV);
    expect(env.NODE_ENV).toBe('development');
    expect(env.API_PORT).toBe('4000');
    expect(env.WEB_URL).toBe('http://localhost:3001');
    expect(env.JWT_SECRET).toBe('propflow-dev-secret');
    expect(env.CORS_ORIGINS).toBe('http://localhost:3001');
    expect(env.TRUST_PROXY).toBe('1');
    expect(env.ENABLE_SWAGGER).toBe('true');
  });

  it('normalizes the web URL and merges extra CORS origins', () => {
    const env = validateEnv({
      ...BASE_ENV,
      WEB_URL: 'https://app.example.com/',
      CORS_ORIGINS: 'https://admin.example.com, https://app.example.com/',
    });
    expect(env.WEB_URL).toBe('https://app.example.com');
    expect(env.CORS_ORIGINS).toBe('https://app.example.com,https://admin.example.com');
  });

  it('rejects missing or malformed values', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL is required/);
    expect(() => validateEnv({ ...BASE_ENV, DATABASE_URL: 'mysql://localhost/db' })).toThrow(
      /PostgreSQL/,
    );
    expect(() => validateEnv({ ...BASE_ENV, API_PORT: '70000' })).toThrow(/API_PORT/);
    expect(() => validateEnv({ ...BASE_ENV, WEB_URL: 'not-a-url' })).toThrow(/WEB_URL/);
    expect(() => validateEnv({ ...BASE_ENV, CORS_ORIGINS: 'ftp://example.com' })).toThrow(
      /CORS_ORIGINS/,
    );
    expect(() => validateEnv({ ...BASE_ENV, TRUST_PROXY: 'many' })).toThrow(/TRUST_PROXY/);
    expect(() => validateEnv({ ...BASE_ENV, ENABLE_SWAGGER: 'sometimes' })).toThrow(/boolean/);
  });

  it('requires a strong non-placeholder JWT secret in production', () => {
    expect(() => validateEnv({ ...BASE_ENV, NODE_ENV: 'production' })).toThrow(
      /JWT_SECRET is required/,
    );
    expect(() =>
      validateEnv({ ...BASE_ENV, NODE_ENV: 'production', JWT_SECRET: 'short' }),
    ).toThrow(/at least 32/);
    expect(() =>
      validateEnv({
        ...BASE_ENV,
        NODE_ENV: 'production',
        JWT_SECRET: 'change-me-to-a-long-random-string',
      }),
    ).toThrow(/placeholder/);

    const strong = 'x'.repeat(48);
    const env = validateEnv({ ...BASE_ENV, NODE_ENV: 'production', JWT_SECRET: strong });
    expect(env.JWT_SECRET).toBe(strong);
    expect(env.ENABLE_SWAGGER).toBe('false');
  });

  it('resolves the JWT secret safely outside ConfigModule validation too', () => {
    expect(resolveJwtSecret(configReader({ NODE_ENV: 'development' }))).toBe('propflow-dev-secret');
    expect(() =>
      resolveJwtSecret(configReader({ NODE_ENV: 'production', JWT_SECRET: 'short' })),
    ).toThrow(/at least 32/);
    const strong = 's'.repeat(48);
    expect(resolveJwtSecret(configReader({ NODE_ENV: 'production', JWT_SECRET: strong }))).toBe(
      strong,
    );
  });

  it('dedupes CORS origins and parses trust proxy flags', () => {
    expect(
      resolveCorsOrigins({
        WEB_URL: 'https://app.example.com/',
        CORS_ORIGINS: 'https://b.example.com, https://app.example.com',
      }),
    ).toEqual(['https://app.example.com', 'https://b.example.com']);
    expect(parseTrustProxy(undefined)).toBe(1);
    expect(parseTrustProxy('false')).toBe(false);
    expect(parseTrustProxy('2')).toBe(2);
    expect(() => parseTrustProxy('0.5')).toThrow(/TRUST_PROXY/);
  });
});
