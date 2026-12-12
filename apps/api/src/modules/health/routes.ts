import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { healthResponseSchema, type HealthResponse } from '@shipverdict/contracts';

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
};
