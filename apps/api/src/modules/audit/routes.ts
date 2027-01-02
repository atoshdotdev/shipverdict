import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { listAuditEvents } from '@shipverdict/contracts';
import { authenticatedSession } from '../auth/session.ts';
import { createAuditRepository } from './repository.ts';
import { createAuditService } from './service.ts';

export const auditRoutes: FastifyPluginAsyncZod = async (app) => {
  const service = createAuditService(createAuditRepository(app.db));

  app.route({
    method: listAuditEvents.method,
    url: listAuditEvents.path,
    schema: {
      summary: 'List organization audit events, newest first',
      description: 'Owners and admins only. Pass nextCursor as cursor to read the next page.',
      params: listAuditEvents.params,
      querystring: listAuditEvents.query,
      response: listAuditEvents.response,
    },
    async handler(request, reply) {
      const result = await service.list(
        request.params.organizationId,
        authenticatedSession(request).user.id,
        request.query,
      );

      if (result.error === 'unavailable')
        return reply.code(404).send({ message: 'Organization not found' });

      if (result.error === 'forbidden')
        return reply.code(403).send({ message: 'Audit history access required' });

      if (result.error === 'cursor')
        return reply.code(400).send({ message: 'Invalid audit cursor' });

      return result;
    },
  });
};
