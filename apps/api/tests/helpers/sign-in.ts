import { makeSignature } from 'better-auth/crypto';
import { users } from '../../src/modules/auth/schema.ts';
import type { FastifyInstance } from 'fastify';

export async function signIn(app: FastifyInstance, id: string, emailVerified = true) {
  const auth = await app.auth.$context;
  await app.db
    .insert(users)
    .values({ id, name: 'Test', email: id + '@example.test', emailVerified });
  const { token } = await auth.internalAdapter.createSession(id);
  const signed = token + '.' + (await makeSignature(token, auth.secret));
  return { cookie: auth.authCookies.sessionToken.name + '=' + encodeURIComponent(signed) };
}
