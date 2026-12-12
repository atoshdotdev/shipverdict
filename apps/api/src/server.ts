import { buildApp } from './app.js';

const app = buildApp();

try {
  await app.ready();

  await app.listen({
    host: app.config.HOST,
    port: app.config.PORT,
  });
} catch (error) {
  app.log.error({ err: error }, 'Failed to start API');
  process.exitCode = 1;
  await app.close();
}
