import { onTestFinished, vi } from 'vite-plus/test';
import { buildApp } from '../../src/app.ts';
import * as config from '../../src/config/index.ts';

export async function startApp(googleEnabled = false) {
  const env = {
    DATABASE_URL: 'postgresql://localhost/test',
    BETTER_AUTH_URL: 'http://localhost',
    BETTER_AUTH_SECRET: crypto.randomUUID(),
    GOOGLE_ENABLED: String(googleEnabled),
    GOOGLE_CLIENT_ID: 'test',
    GOOGLE_CLIENT_SECRET: 'test',
    GOOGLE_CLIENT_SECRET_FILE: '',
    LOG_LEVEL: 'silent',
  };
  const configData = vi.spyOn(config, 'configData').mockReturnValue(env);
  onTestFinished(() => configData.mockRestore());
  const app = buildApp();
  app.addHook('onRequest', async (request) => {
    request.log.level = 'silent';
  });
  onTestFinished(() => app.close());
  await app.ready();
  return app;
}
