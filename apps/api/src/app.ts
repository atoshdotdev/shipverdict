import fastifyEnv from '@fastify/env';
import Fastify from 'fastify';
import { configSchema } from './config/index.js';
import { registerDatabase } from './database/index.js';
import { healthRoutes } from './modules/health/routes.js';

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(fastifyEnv, { schema: configSchema });
  registerDatabase(app);

  app.register(
    async (api) => {
      api.register(healthRoutes);
    },
    { prefix: '/api' },
  );

  return app;
}
