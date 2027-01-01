import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import {
  acceptInvitation,
  createInvitation,
  declineInvitation,
  listInvitations,
  previewInvitation,
  resendInvitation,
  revokeInvitation,
} from '@shipverdict/contracts';
import { authenticatedSession } from '../auth/session.ts';
import { createInvitationRepository } from './repository.ts';
import {
  createInvitationService,
  InvitationUnavailable,
  InvitationConflict,
  InvitationForbidden,
} from './service.ts';

export const invitationRoutes: FastifyPluginAsyncZod = async (app) => {
  const service = createInvitationService(
    createInvitationRepository(app.db),
    app.config.BETTER_AUTH_URL,
    app.config.ORGANIZATION_INVITATION_EXPIRES_IN_SECONDS,
  );

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof InvitationUnavailable)
      return reply.code(404).send({ message: 'Invitation unavailable' });

    if (error instanceof InvitationForbidden)
      return reply.code(403).send({ message: 'Invitation action not permitted' });

    if (error instanceof InvitationConflict)
      return reply.code(409).send({ message: error.message });

    throw error;
  });

  app.route({
    method: listInvitations.method,
    url: listInvitations.path,
    schema: {
      summary: 'List pending invitations I can manage',
      params: listInvitations.params,
      response: listInvitations.response,
    },
    async handler(request) {
      return service.list(authenticatedSession(request).user.id, request.params.organizationId);
    },
  });

  app.route({
    method: createInvitation.method,
    url: createInvitation.path,
    schema: {
      summary: 'Issue an organization invitation',
      params: createInvitation.params,
      body: createInvitation.body,
      response: createInvitation.response,
    },
    async handler(request, reply) {
      const invitation = await service.create(
        authenticatedSession(request).user.id,
        request.params.organizationId,
        request.body,
      );

      return reply.code(201).send(invitation);
    },
  });

  for (const [endpoint, action, summary] of [
    [revokeInvitation, 'revoke', 'Revoke invitation'],
    [resendInvitation, 'resend', 'Replace invitation with a fresh link'],
  ] as const) {
    app.route({
      method: endpoint.method,
      url: endpoint.path,
      schema: {
        summary,
        params: endpoint.params,
        body: endpoint.body,
        response: endpoint.response,
      },
      async handler(request) {
        return service[action](
          authenticatedSession(request).user.id,
          request.params.organizationId,
          request.body.invitationId,
        );
      },
    });
  }

  for (const [endpoint, action, summary] of [
    [previewInvitation, 'preview', 'Preview invitation for my verified email'],
    [acceptInvitation, 'accept', 'Accept invitation and join organization'],
    [declineInvitation, 'decline', 'Decline invitation'],
  ] as const) {
    app.route({
      method: endpoint.method,
      url: endpoint.path,
      schema: { summary, body: endpoint.body, response: endpoint.response },
      async handler(request) {
        return service[action](authenticatedSession(request).user, request.body.invitationId);
      },
    });
  }
};
