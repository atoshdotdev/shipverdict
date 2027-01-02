import type { FastifyPluginAsync } from 'fastify';
import { buildApp } from '../../src/app.ts';
import { loggingOptions } from '../../src/config/logging.ts';

export interface TestOptions {
  databaseUrl?: string;
  origin?: string;
  invitationLifetimeSeconds?: string;
  allowOrganizationCreation?: boolean;
  googleEnabled?: boolean;
  routes?: FastifyPluginAsync;
  logs?: string[];
}

export function createTestApp({
  databaseUrl,
  origin = 'http://localhost',
  invitationLifetimeSeconds,
  allowOrganizationCreation = true,
  googleEnabled = false,
  routes,
  logs,
}: TestOptions = {}) {
  const env = {
    DATABASE_URL: databaseUrl ?? 'postgresql://localhost/test',
    BETTER_AUTH_URL: origin,
    BETTER_AUTH_SECRET: crypto.randomUUID(),
    ALLOW_ORGANIZATION_CREATION: String(allowOrganizationCreation),
    ORGANIZATION_INVITATION_EXPIRES_IN_SECONDS: invitationLifetimeSeconds,
    GOOGLE_ENABLED: String(googleEnabled),
    GOOGLE_CLIENT_ID: 'test',
    GOOGLE_CLIENT_SECRET: 'test',
    GOOGLE_CLIENT_SECRET_FILE: '',
    LOG_LEVEL: logs ? 'info' : 'silent',
  };
  const app = buildApp(
    {
      logger: {
        ...loggingOptions.logger,
        transport: undefined,
        stream: {
          write: (line) => {
            logs?.push(line);
          },
        },
      },
    },
    () => env,
  );
  if (routes) app.register(routes);
  return app;
}
