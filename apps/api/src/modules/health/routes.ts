import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { healthResponseSchema, type HealthResponse } from '@shipverdict/contracts';
import { sql } from 'drizzle-orm';
import { z } from 'zod/v4';

export const healthRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/health',
    {
      schema: {
        summary: 'Check API health',
        response: { 200: healthResponseSchema },
      },
    },
    async (): Promise<HealthResponse> => ({ status: 'ok' }),
  );

  app.get(
    '/ready',
    {
      logLevel: 'warn',
      schema: {
        summary: 'Check API readiness and PostgreSQL connectivity',
        response: {
          200: healthResponseSchema,
          503: z.object({ status: z.literal('unavailable') }),
        },
      },
    },
    async (request, reply) => {
      try {
        await app.db.execute(sql`select 1`);
        return reply.code(200).send({ status: 'ok' });
      } catch (error) {
        request.log.error({ err: error }, 'PostgreSQL readiness check failed');
        return reply.code(503).send({ status: 'unavailable' });
      }
    },
  );
};
