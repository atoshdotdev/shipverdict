import fastifyEnv from '@fastify/env';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from '@fastify/type-provider-zod';
import Fastify from 'fastify';
import { configData, configSchema } from './config/index.ts';
import { loggingOptions } from './config/logging.ts';
import { registerDatabase } from './database/index.ts';
import { authRoutes } from './modules/auth/routes.ts';
import { healthRoutes } from './modules/health/routes.ts';

export function buildApp() {
  const app = Fastify(loggingOptions);

  app.register(fastifyEnv, () => ({ schema: configSchema, data: configData() }));

  app.after(async (error) => {
    if (error) throw error;
    app.log.level = app.config.LOG_LEVEL;
    registerDatabase(app);
  });

  app.register(fastifySwagger, {
    openapi: {
      openapi: '3.1.0',
      info: { title: 'ShipVerdict API', version: '0.0.0' },
    },
    transform: jsonSchemaTransform,
  });

  app.register(fastifySwaggerUi, { routePrefix: '/docs' });

  app.register(
    async (api) => {
      api.setValidatorCompiler(validatorCompiler);
      api.setSerializerCompiler(serializerCompiler);
      api.register(healthRoutes);
      api.register(authRoutes, { prefix: '/auth' });
    },
    { prefix: '/api' },
  );

  return app;
}
