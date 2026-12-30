import type { FastifyServerOptions } from 'fastify';

export const logLevels = ['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent'] as const;
export const defaultLogLevel = 'info';

export const loggingOptions = {
  logger: {
    level: defaultLogLevel,
    transport:
      process.env.NODE_ENV === 'development'
        ? {
            target: 'pino-pretty',
            options: { translateTime: 'SYS:HH:MM:ss.l', ignore: 'pid,hostname' },
          }
        : undefined,
    redact: ['headers.authorization', 'headers.cookie', 'headers["set-cookie"]', 'err.headers'],
    serializers: {
      req(request) {
        return { method: request.method, url: request.url.split('?', 1)[0] };
      },
    },
  },
} satisfies FastifyServerOptions;
