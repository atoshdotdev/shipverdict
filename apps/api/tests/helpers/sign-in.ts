import { makeSignature } from 'better-auth/crypto';
import { users } from '../../src/modules/auth/schema.ts';
import type { startApp } from './start-app.ts';

export async function signIn(
  app: Awaited<ReturnType<typeof startApp>>,
  id: string,
  emailVerified = true,
) {
  const auth = await app.auth.$context;
  await app.db
    .insert(users)
    .values({ id, name: 'Test', email: id + '@example.test', emailVerified });
  const { token } = await auth.internalAdapter.createSession(id);
  const signed = token + '.' + (await makeSignature(token, auth.secret));
  return { cookie: auth.authCookies.sessionToken.name + '=' + encodeURIComponent(signed) };
}
