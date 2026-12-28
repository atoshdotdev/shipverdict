import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { checkHealth, checkReadiness } from '@shipverdict/contracts';
import { sql } from 'drizzle-orm';

export const healthRoutes: FastifyPluginAsyncZod = async (app) => {
  const { db } = app;

  app.route({
    method: checkHealth.method,
    url: checkHealth.path,
    schema: {
      summary: 'Check API health',
      response: checkHealth.response,
    },
    async handler() {
      return { status: 'ok' } as const;
    },
  });

  app.route({
    method: checkReadiness.method,
    url: checkReadiness.path,
    logLevel: 'warn',
    schema: {
      summary: 'Check API readiness and PostgreSQL connectivity',
      response: checkReadiness.response,
    },
    async handler(request, reply) {
      try {
        await db.execute(sql`select 1`);
        return reply.code(200).send({ status: 'ok' });
      } catch (error) {
        request.log.error({ err: error }, 'PostgreSQL readiness check failed');
        return reply.code(503).send({ status: 'unavailable' });
      }
    },
  });
};
