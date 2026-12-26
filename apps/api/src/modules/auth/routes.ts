import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { listAuthProviders } from '@shipverdict/contracts';
import { fromNodeHeaders } from 'better-auth/node';
import { createAuth } from './auth.ts';
import { getSocialProviders } from './providers.ts';

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  const { BETTER_AUTH_URL, BETTER_AUTH_SECRET } = app.config;
  const socialProviders = getSocialProviders(app.config);
  const enabledProviders = listAuthProviders.response[200].parse({
    providers: Object.keys(socialProviders),
  });

  const auth = createAuth(app.db, {
    baseURL: BETTER_AUTH_URL,
    secret: BETTER_AUTH_SECRET,
    socialProviders,
  });

  await auth.$context;

  app.route({
    method: listAuthProviders.method,
    url: listAuthProviders.path,
    schema: {
      summary: 'List enabled sign-in providers',
      response: listAuthProviders.response,
    },
    async handler(_request, reply) {
      return reply.header('Cache-Control', 'no-store').send(enabledProviders);
    },
  });

  // Better Auth parses the request body according to its content type.
  app.removeAllContentTypeParsers();
  app.addContentTypeParser('*', { parseAs: 'buffer' }, (_request, body, done) => done(null, body));

  app.route<{ Body: Buffer | undefined }>({
    method: ['GET', 'POST'],
    url: '/auth/*',
    async handler(request, reply) {
      const url = new URL(request.url, BETTER_AUTH_URL);
      const response = await auth.handler(
        new Request(url, {
          method: request.method,
          headers: fromNodeHeaders(request.headers),
          body: request.body && new Uint8Array(request.body),
        }),
      );

      return reply.send(response);
    },
  });
};
