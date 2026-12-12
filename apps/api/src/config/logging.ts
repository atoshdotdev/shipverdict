import type { FastifyServerOptions } from 'fastify';

export const logLevels = ['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent'] as const;
export const defaultLogLevel = 'info';

export const loggingOptions = {
  logger: {
    level: defaultLogLevel,
    redact: ['headers.authorization', 'headers.cookie', 'headers["set-cookie"]'],
    serializers: {
      req(request) {
        return { method: request.method, url: request.url.split('?', 1)[0] };
      },
    },
  },
} satisfies FastifyServerOptions;
