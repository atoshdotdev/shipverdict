import { buildApp } from './app.ts';

const app = buildApp();

try {
  await app.ready();

  await app.listen({
    host: app.config.HOST,
    port: app.config.PORT,
  });

  const close = () => {
    void app.close().catch((error: unknown) => {
      app.log.error({ err: error }, 'Failed to stop API');
      process.exitCode = 1;
    });
  };

  process.once('SIGINT', close);
  process.once('SIGTERM', close);
} catch (error) {
  app.log.error({ err: error }, 'Failed to start API');
  process.exitCode = 1;
  await app.close();
}
