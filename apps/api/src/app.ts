import { STATUS_CODES } from 'node:http';
import fastifyEnv from '@fastify/env';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from '@fastify/type-provider-zod';
import Fastify, { type FastifyServerOptions } from 'fastify';
import { configData, configSchema } from './config/index.ts';
import { loggingOptions } from './config/logging.ts';
import { databasePlugin } from './database/index.ts';
import { auditRoutes } from './modules/audit/routes.ts';
import { authPlugin } from './modules/auth/auth.ts';
import { authRoutes } from './modules/auth/routes.ts';
import { requireSession } from './modules/auth/session.ts';
import { invitationRoutes } from './modules/invitations/routes.ts';
import { healthRoutes } from './modules/health/routes.ts';
import { memberRoutes } from './modules/members/routes.ts';
import { organizationRoutes } from './modules/organizations/routes.ts';

export function buildApp(
  options: Pick<FastifyServerOptions, 'logger'> = loggingOptions,
  readConfig = configData,
) {
  const app = Fastify(options);

  app.setNotFoundHandler((_request, reply) => {
    return reply
      .code(404)
      .send({ statusCode: 404, error: 'Not Found', message: 'Route not found' });
  });

  app.setErrorHandler((error, request, reply) => {
    const statusCode = errorStatusCode(error);
    if (statusCode < 500 && error instanceof Error) {
      return reply.code(statusCode).send(error);
    }

    request.log.error({ err: error }, 'Unhandled request error');
    const message = STATUS_CODES[statusCode] ?? 'Internal Server Error';
    return reply.code(statusCode).send({ statusCode, error: message, message });
  });

  app.register(fastifyEnv, () => ({ schema: configSchema, data: readConfig() }));

  app.after(async (error) => {
    if (error) throw error;
    app.log.level = app.config.LOG_LEVEL;
  });

  app.register(databasePlugin);
  app.register(authPlugin);

  app.register(fastifySwagger, {
    openapi: {
      openapi: '3.2.1',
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
      api.register(authRoutes);
      api.register(async (authenticated) => {
        authenticated.register(requireSession);
        authenticated.register(organizationRoutes);
        authenticated.register(invitationRoutes);
        authenticated.register(memberRoutes);
        authenticated.register(auditRoutes);
      });
    },
    { prefix: '/api' },
  );

  return app;
}

function errorStatusCode(error: unknown): number {
  if (!(error instanceof Error)) return 500;

  const statusCode = 'statusCode' in error ? error.statusCode : undefined;
  const status = 'status' in error ? error.status : undefined;

  let result: number | undefined;
  for (const code of [statusCode, status]) {
    if (code === undefined) continue;
    if (typeof code !== 'number' || !Number.isInteger(code)) return 500;
    if (code < 400 || code > 599) continue;
    if (result !== undefined && result !== code) return 500;
    result = code;
  }

  return result ?? 500;
}
