import { defaultLogLevel, logLevels } from './logging.js';

interface ApiConfig {
  HOST: string;
  PORT: number;
  DATABASE_URL: string;
  LOG_LEVEL: (typeof logLevels)[number];
}

declare module 'fastify' {
  interface FastifyInstance {
    config: ApiConfig;
  }
}

export const configSchema = {
  type: 'object',
  required: ['DATABASE_URL'],
  properties: {
    HOST: { type: 'string', minLength: 1, default: '127.0.0.1' },
    PORT: { type: 'integer', minimum: 0, maximum: 65535, default: 3000 },
    DATABASE_URL: { type: 'string', pattern: '^postgres(?:ql)?://\\S+$' },
    LOG_LEVEL: { type: 'string', enum: logLevels, default: defaultLogLevel },
  },
};
