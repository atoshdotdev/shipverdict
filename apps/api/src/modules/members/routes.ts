import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { changeMembership, listMembers } from '@shipverdict/contracts';
import { authenticatedSession } from '../auth/session.ts';
import { createMemberRepository } from './repository.ts';
import {
  createMemberService,
  MembershipConflict,
  MembershipForbidden,
  MembershipUnavailable,
} from './service.ts';

export const memberRoutes: FastifyPluginAsyncZod = async (app) => {
  const service = createMemberService(createMemberRepository(app.db));

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof MembershipUnavailable)
      return reply.code(404).send({ message: 'Membership not found' });

    if (error instanceof MembershipForbidden)
      return reply.code(403).send({ message: error.message || 'Membership action not permitted' });

    if (error instanceof MembershipConflict)
      return reply.code(409).send({ message: error.message });

    throw error;
  });

  app.route({
    method: listMembers.method,
    url: listMembers.path,
    schema: {
      summary: 'List members and available actions',
      params: listMembers.params,
      querystring: listMembers.query,
      response: listMembers.response,
    },
    async handler(request) {
      return service.list(
        request.params.organizationId,
        authenticatedSession(request).user.id,
        request.query,
      );
    },
  });

  app.route({
    method: changeMembership.method,
    url: changeMembership.path,
    schema: {
      summary: 'Change a member role, suspend, reactivate, remove or leave',
      params: changeMembership.params,
      body: changeMembership.body,
      response: changeMembership.response,
    },
    async handler(request) {
      return service.change(
        request.params.organizationId,
        authenticatedSession(request).session,
        request.body,
      );
    },
  });
};
