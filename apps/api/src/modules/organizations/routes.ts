import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import {
  activateOrganization,
  createOrganization,
  getOrganization,
  listOrganizations,
  updateOrganization,
} from '@shipverdict/contracts';
import { authenticatedSession } from '../auth/session.ts';
import type { FastifyRequest } from 'fastify';
import { createOrganizationRepository, OrganizationSlugConflict } from './repository.ts';
import { createOrganizationService, SessionExpired } from './service.ts';

function session(request: FastifyRequest) {
  return authenticatedSession(request).session;
}

const missing = { message: 'Organization not found' };

export const organizationRoutes: FastifyPluginAsyncZod = async (app) => {
  const organizations = createOrganizationService(
    createOrganizationRepository(app.db),
    app.config.ALLOW_ORGANIZATION_CREATION,
  );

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
