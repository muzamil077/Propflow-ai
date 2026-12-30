import type { ConfigService } from '@nestjs/config';

const PLACEHOLDER_SECRETS = [
  'propflow-dev-secret',
  'change-me',
  'change-me-to-a-long-random-string',
  'change-me-too',
  'secret',
];

function text(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  const parsed = String(value).trim();
  return parsed.length > 0 ? parsed : undefined;
}

function isPlaceholderSecret(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return PLACEHOLDER_SECRETS.some((placeholder) => normalized === placeholder || normalized.startsWith('change-me'));
}

function parseWebUrl(value: string | undefined): string {
  const candidate = value ?? 'http://localhost:3001';
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error('WEB_URL must be a valid http(s) URL.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('WEB_URL must be a valid http(s) URL.');
  }
  return candidate.replace(/\/+$/, '');
}

function parseOrigins(raw: string | undefined): string[] {
  if (!raw) return [];
  const origins: string[] = [];
  for (const part of raw.split(',')) {
    const candidate = part.trim();
    if (!candidate) continue;
    let url: URL;
    try {
      url = new URL(candidate);
    } catch {
      throw new Error(`CORS_ORIGINS contains an invalid origin: ${candidate}`);
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error(`CORS_ORIGINS only accepts http(s) origins: ${candidate}`);
    }
    origins.push(url.origin);
  }
  return origins;
}

export interface AppEnvironment {
  nodeEnv: string;
  apiPort: number;
  webUrl: string;
  corsOrigins: string[];
  trustProxy: number | false;
  enableSwagger: boolean;
}

export function resolveCorsOrigins(env: {
  WEB_URL?: string;
  CORS_ORIGINS?: string;
}): string[] {
  const normalizedWebUrl = parseWebUrl(text(env.WEB_URL));
  const webOrigin = new URL(normalizedWebUrl).origin;
  return Array.from(new Set([webOrigin, ...parseOrigins(text(env.CORS_ORIGINS))]));
}

export function parseTrustProxy(raw: unknown): number | false {
  const value = text(raw);
  if (value === undefined) return 1;
  const normalized = value.toLowerCase();
  if (['false', '0', 'off', 'no'].includes(normalized)) return false;
  if (['true', 'on', 'yes'].includes(normalized)) return 1;
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 10) return parsed;
  throw new Error('TRUST_PROXY must be false, true or an integer between 1 and 10.');
}

export function parseBoolean(raw: unknown, fallback = false): boolean {
  const value = text(raw);
  if (value === undefined) return fallback;
  const normalized = value.toLowerCase();
  if (['true', '1', 'on', 'yes'].includes(normalized)) return true;
  if (['false', '0', 'off', 'no'].includes(normalized)) return false;
  throw new Error(`Expected a boolean value, received: ${value}`);
}

export function resolveJwtSecret(config: Pick<ConfigService, 'get'>): string {
  const secret = text(config.get<string>('JWT_SECRET'));
  const nodeEnv = text(config.get<string>('NODE_ENV')) ?? process.env.NODE_ENV ?? 'development';
  const isProduction = nodeEnv === 'production';

  if (isProduction) {
    if (!secret || secret.length < 32 || isPlaceholderSecret(secret)) {
      throw new Error(
        'JWT_SECRET must be a non-placeholder secret of at least 32 characters in production.',
      );
    }
    return secret;
  }

  return secret ?? 'propflow-dev-secret';
}

/**
 * Validates and normalises API environment variables during ConfigModule boot.
 * Fail fast on invalid configuration so a misconfigured deployment never starts
 * with weak production secrets or broken origins.
 */
export function validateEnv(raw: Record<string, unknown>): Record<string, unknown> {
  const errors: string[] = [];
  const env: Record<string, unknown> = { ...raw };

  const nodeEnv = text(raw.NODE_ENV) ?? 'development';
  env.NODE_ENV = nodeEnv;
  const isProduction = nodeEnv === 'production';

  const databaseUrl = text(raw.DATABASE_URL);
  if (!databaseUrl) {
    errors.push('DATABASE_URL is required.');
  } else if (!/^postgres(ql)?:\/\//i.test(databaseUrl)) {
    errors.push('DATABASE_URL must be a PostgreSQL connection string.');
  }

  const portRaw = text(raw.API_PORT) ?? '4000';
  const port = Number(portRaw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push('API_PORT must be an integer between 1 and 65535.');
  } else {
    env.API_PORT = String(port);
  }

  let webUrl = 'http://localhost:3001';
  try {
    webUrl = parseWebUrl(text(raw.WEB_URL));
    env.WEB_URL = webUrl;
  } catch (error) {
    errors.push(error instanceof Error ? error.message : 'WEB_URL is invalid.');
  }

  let corsOrigins: string[] = [];
  try {
    corsOrigins = Array.from(
      new Set([new URL(webUrl).origin, ...parseOrigins(text(raw.CORS_ORIGINS))]),
    );
    env.CORS_ORIGINS = corsOrigins.join(',');
  } catch (error) {
    errors.push(error instanceof Error ? error.message : 'CORS_ORIGINS is invalid.');
  }

  let trustProxy: number | false = 1;
  try {
    trustProxy = parseTrustProxy(raw.TRUST_PROXY);
    env.TRUST_PROXY = trustProxy === false ? 'false' : String(trustProxy);
  } catch (error) {
    errors.push(error instanceof Error ? error.message : 'TRUST_PROXY is invalid.');
  }

  try {
    env.ENABLE_SWAGGER = parseBoolean(raw.ENABLE_SWAGGER, !isProduction) ? 'true' : 'false';
  } catch (error) {
    errors.push(error instanceof Error ? error.message : 'ENABLE_SWAGGER is invalid.');
  }

  const jwtSecret = text(raw.JWT_SECRET);
  if (isProduction) {
    if (!jwtSecret) {
      errors.push('JWT_SECRET is required in production.');
    } else if (jwtSecret.length < 32) {
      errors.push('JWT_SECRET must be at least 32 characters in production.');
    } else if (isPlaceholderSecret(jwtSecret)) {
      errors.push('JWT_SECRET must not use the example placeholder in production.');
    }
    if (jwtSecret) env.JWT_SECRET = jwtSecret;
  } else {
    env.JWT_SECRET = jwtSecret ?? 'propflow-dev-secret';
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n- ${errors.join('\n- ')}`);
  }

  return env;
}

export function readAppEnvironment(config: ConfigService): AppEnvironment {
  const nodeEnv = text(config.get<string>('NODE_ENV')) ?? 'development';
  const port = Number(text(config.get<string>('API_PORT')) ?? '4000');
  const webUrl = parseWebUrl(text(config.get<string>('WEB_URL')));
  return {
    nodeEnv,
    apiPort: port,
    webUrl,
    corsOrigins: resolveCorsOrigins({
      WEB_URL: webUrl,
      CORS_ORIGINS: config.get<string>('CORS_ORIGINS'),
    }),
    trustProxy: parseTrustProxy(config.get<string>('TRUST_PROXY')),
    enableSwagger: parseBoolean(config.get<string>('ENABLE_SWAGGER'), nodeEnv !== 'production'),
  };
}
