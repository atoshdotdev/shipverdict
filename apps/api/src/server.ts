import { buildApp } from './app.js';

try {
  const app = await buildApp();
  await app.listen({
    host: app.config.HOST,
    port: app.config.PORT,
  });
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
