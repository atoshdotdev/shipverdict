import type { FastifyPluginAsync } from 'fastify';
import { onTestFinished, vi } from 'vite-plus/test';
import { buildApp } from '../../src/app.ts';
import { loggingOptions } from '../../src/config/logging.ts';
import * as config from '../../src/config/index.ts';

interface TestOptions {
  databaseUrl?: string;
  invitationLifetimeSeconds?: string;
  allowOrganizationCreation?: boolean;
  googleEnabled?: boolean;
  routes?: FastifyPluginAsync;
  logs?: string[];
}

export async function startApp({
  databaseUrl,
  invitationLifetimeSeconds,
  allowOrganizationCreation = true,
  googleEnabled = false,
  routes,
  logs,
}: TestOptions = {}) {
  const env = {
    DATABASE_URL: databaseUrl ?? 'postgresql://localhost/test',
    BETTER_AUTH_URL: 'http://localhost',
    BETTER_AUTH_SECRET: crypto.randomUUID(),
    ALLOW_ORGANIZATION_CREATION: String(allowOrganizationCreation),
    ORGANIZATION_INVITATION_EXPIRES_IN_SECONDS: invitationLifetimeSeconds,
    GOOGLE_ENABLED: String(googleEnabled),
    GOOGLE_CLIENT_ID: 'test',
    GOOGLE_CLIENT_SECRET: 'test',
    GOOGLE_CLIENT_SECRET_FILE: '',
    LOG_LEVEL: logs ? 'info' : 'silent',
  };
  const configData = vi.spyOn(config, 'configData').mockReturnValue(env);
  onTestFinished(() => configData.mockRestore());
  const app = buildApp({
    logger: {
      ...loggingOptions.logger,
      transport: undefined,
      stream: {
        write: (line) => {
          logs?.push(line);
        },
      },
    },
  });
  onTestFinished(() => app.close());
  if (routes) app.register(routes);
  await app.ready();
  return app;
}
