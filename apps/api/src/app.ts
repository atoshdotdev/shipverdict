import fastifyEnv from '@fastify/env';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from '@fastify/type-provider-zod';
import Fastify from 'fastify';
import { configSchema } from './config/index.js';
import { loggingOptions } from './config/logging.js';
import { registerDatabase } from './database/index.js';
import { healthRoutes } from './modules/health/routes.js';

export function buildApp() {
  const app = Fastify(loggingOptions);

  app.register(fastifyEnv, { schema: configSchema });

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
    },
    { prefix: '/api' },
  );

  return app;
}
