import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyPluginAsync } from 'fastify';
import { createAuth } from './auth.ts';

export const authRoutes: FastifyPluginAsync = async (app) => {
  const { BETTER_AUTH_URL, BETTER_AUTH_SECRET } = app.config;
  const auth = createAuth(app.db, { baseURL: BETTER_AUTH_URL, secret: BETTER_AUTH_SECRET });
  await auth.$context;

  // Better Auth parses the request body according to its content type.
  app.removeAllContentTypeParsers();
  app.addContentTypeParser('*', { parseAs: 'buffer' }, (_request, body, done) => done(null, body));

  app.route<{ Body: Buffer | undefined }>({
    method: ['GET', 'POST'],
    url: '/*',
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
