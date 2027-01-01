import { readFileSync } from 'node:fs';
import { defaultLogLevel, logLevels } from './logging.ts';

export interface ApiConfig {
  HOST: string;
  PORT: number;
  DATABASE_URL: string;
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  ALLOW_ORGANIZATION_CREATION: boolean;
  ORGANIZATION_INVITATION_EXPIRES_IN_SECONDS: number;
  GOOGLE_ENABLED: boolean;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_SECRET_FILE?: string;
  LOG_LEVEL: (typeof logLevels)[number];
}

declare module 'fastify' {
  interface FastifyInstance {
    config: ApiConfig;
  }
}

export const configSchema = {
  type: 'object',
  required: ['DATABASE_URL', 'BETTER_AUTH_URL', 'BETTER_AUTH_SECRET'],
  properties: {
    HOST: { type: 'string', minLength: 1, default: '127.0.0.1' },
    PORT: { type: 'integer', minimum: 0, maximum: 65535, default: 3000 },
    DATABASE_URL: { type: 'string', pattern: '^postgres(?:ql)?://\\S+$' },
    BETTER_AUTH_URL: { type: 'string', pattern: '^https?://[^/?#@\\s]+/?$' },
    BETTER_AUTH_SECRET: { type: 'string', minLength: 32 },
    ALLOW_ORGANIZATION_CREATION: { type: 'boolean', default: true },
    ORGANIZATION_INVITATION_EXPIRES_IN_SECONDS: {
      type: 'integer',
      minimum: 300,
      maximum: 2592000,
      default: 604800,
    },
    GOOGLE_ENABLED: { type: 'boolean', default: false },
    GOOGLE_CLIENT_ID: { type: 'string' },
    GOOGLE_CLIENT_SECRET: { type: 'string' },
    GOOGLE_CLIENT_SECRET_FILE: { type: 'string' },
    LOG_LEVEL: { type: 'string', enum: logLevels, default: defaultLogLevel },
  },
};

export function configData() {
  const { DATABASE_URL_FILE, BETTER_AUTH_SECRET_FILE } = process.env;

  return {
    ...process.env,
    ...(DATABASE_URL_FILE && { DATABASE_URL: readFileSync(DATABASE_URL_FILE, 'utf8').trim() }),
    ...(BETTER_AUTH_SECRET_FILE && {
      BETTER_AUTH_SECRET: readFileSync(BETTER_AUTH_SECRET_FILE, 'utf8').trim(),
    }),
  };
}
