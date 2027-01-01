import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import {
  activateOrganization,
  createOrganization,
  getOrganization,
  listOrganizations,
  updateOrganization,
} from '@shipverdict/contracts';
import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyRequest } from 'fastify';
import { createOrganizationRepository, OrganizationSlugConflict } from './repository.ts';
import { createOrganizationService, type OrganizationSession, SessionExpired } from './service.ts';

function session(request: FastifyRequest) {
  return request.getDecorator<OrganizationSession>('organizationSession');
}

const missing = { message: 'Organization not found' };

export const organizationRoutes: FastifyPluginAsyncZod = async (app) => {
  const origin = new URL(app.config.BETTER_AUTH_URL).origin;

  const organizations = createOrganizationService(
    createOrganizationRepository(app.db),
    app.config.ALLOW_ORGANIZATION_CREATION,
  );

  app.decorateRequest('organizationSession', null);

  app.addHook('onRequest', async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');

    if (
      request.method !== 'GET' &&
      request.headers.origin !== undefined &&
      request.headers.origin !== origin
    ) {
      return reply.code(403).send({ message: 'Untrusted origin' });
    }

    const auth = await app.auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
      query: { disableCookieCache: true, disableRefresh: true },
    });

    if (!auth) return reply.code(401).send({ message: 'Sign in required' });

    request.setDecorator('organizationSession', auth.session);
  });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof SessionExpired)
      return reply.code(401).send({ message: 'Session expired' });

    if (error instanceof OrganizationSlugConflict) {
      return reply.code(409).send({ message: 'Organization slug unavailable' });
    }

    throw error;
  });

  app.route({
    method: listOrganizations.method,
    url: listOrganizations.path,
    schema: {
      summary: 'List my organizations and active selection',
      response: listOrganizations.response,
    },
    async handler(request) {
      return organizations.listForUser(session(request));
    },
  });

  app.route({
    method: getOrganization.method,
    url: getOrganization.path,
    schema: {
      summary: 'Get my organization by slug',
      params: getOrganization.params,
      response: getOrganization.response,
    },
    async handler(request, reply) {
      const org = await organizations.findBySlug(session(request).userId, request.params.slug);
      return org ?? reply.code(404).send(missing);
    },
  });

  app.route({
    method: createOrganization.method,
    url: createOrganization.path,
    schema: {
      summary: 'Create an organization as its owner and activate it',
      body: createOrganization.body,
      response: createOrganization.response,
    },
    async handler(request, reply) {
      const org = await organizations.create(session(request), request.body);
      if (org === 'forbidden')
        return reply.code(403).send({ message: 'Organization creation disabled' });
      return reply.code(201).send(org);
    },
  });

  app.route({
    method: updateOrganization.method,
    url: updateOrganization.path,
    schema: {
      summary: 'Update organization name or slug',
      params: updateOrganization.params,
      body: updateOrganization.body,
      response: updateOrganization.response,
    },
    async handler(request, reply) {
      const org = await organizations.update(
        session(request).userId,
        request.params.id,
        request.body,
      );

      if (org === 'forbidden')
        return reply.code(403).send({ message: 'Cannot update organization' });

      return org ?? reply.code(404).send(missing);
    },
  });

  app.route({
    method: activateOrganization.method,
    url: activateOrganization.path,
    schema: {
      summary: 'Select an organization for this session',
      body: activateOrganization.body,
      response: activateOrganization.response,
    },
    async handler(request, reply) {
      const org = await organizations.activate(session(request), request.body.organizationId);
      return org ?? reply.code(404).send(missing);
    },
  });
};
