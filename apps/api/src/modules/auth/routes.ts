import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { listAuthProviders } from '@shipverdict/contracts';
import { fromNodeHeaders } from 'better-auth/node';

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  const { auth } = app;
  const enabledProviders = listAuthProviders.response[200].parse({
    providers: Object.keys(auth.options.socialProviders ?? {}),
  });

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
      const url = new URL(request.url, app.config.BETTER_AUTH_URL);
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
