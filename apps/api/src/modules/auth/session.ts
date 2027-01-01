import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import type { AuthSession } from './auth.ts';

export function authenticatedSession(request: FastifyRequest) {
  return request.getDecorator<AuthSession>('authenticatedSession');
}

const sessionPlugin: FastifyPluginAsyncZod = async (app) => {
  const origin = new URL(app.config.BETTER_AUTH_URL).origin;
  app.decorateRequest('authenticatedSession', null);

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

    request.setDecorator<AuthSession>('authenticatedSession', auth);
  });
};

export const requireSession = fp(sessionPlugin, {
  name: 'require-session',
  dependencies: ['auth'],
});
