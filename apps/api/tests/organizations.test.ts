import { makeSignature } from 'better-auth/crypto';
import { eq } from 'drizzle-orm';
import { expect, test } from 'vite-plus/test';
import { auditEvents } from '../src/modules/audit/schema.ts';
import { members, users } from '../src/modules/auth/schema.ts';
import { startApp } from './helpers/start-app.ts';

const url = '/api/organizations';

test('organization routes require a session and reject cross-origin writes', async () => {
  const app = await startApp();
  expect((await app.inject(url)).statusCode).toBe(401);
  const response = await app.inject({
    method: 'POST',
    url,
    headers: { origin: 'https://other.test' },
  });
  expect(response.statusCode).toBe(403);
});

const databaseUrl = process.env.SHIPVERDICT_TEST_DATABASE_URL;

async function signIn(app: Awaited<ReturnType<typeof startApp>>, id: string) {
  const auth = await app.auth.$context;
  await app.db
    .insert(users)
    .values({ id, name: 'Test', email: id + '@example.test', emailVerified: true });
  const { token } = await auth.internalAdapter.createSession(id);
  const signed = token + '.' + (await makeSignature(token, auth.secret));
  return { cookie: auth.authCookies.sessionToken.name + '=' + encodeURIComponent(signed) };
}

test.skipIf(!databaseUrl)(
  'creation policy is enforced and visible to authenticated users',
  async () => {
    const app = await startApp({ databaseUrl, allowOrganizationCreation: false });
    const headers = await signIn(app, crypto.randomUUID());
    const result = await app.inject({
      method: 'POST',
      url,
      headers,
      payload: { name: 'Example', slug: crypto.randomUUID() },
    });
    expect(result.statusCode).toBe(403);
    expect((await app.inject({ url, headers })).json()).toEqual({
      canCreate: false,
      activeOrganizationId: null,
      organizations: [],
    });
  },
);

test.skipIf(!databaseUrl)(
  'organization membership, selection and audit history in PostgreSQL',
  async () => {
    const app = await startApp({ databaseUrl });
    const owner = await signIn(app, crypto.randomUUID());
    const userId = crypto.randomUUID();
    const other = await signIn(app, userId);
    const payload = { name: 'Example', slug: crypto.randomUUID() };
    const create = (slug: string) =>
      app.inject({ method: 'POST', url, headers: owner, payload: { ...payload, slug } });
    for (const invalid of ['api', 'login', 'admin', 'settings', 'UPPER', 'a--b', 'a/b']) {
      expect((await create(invalid)).statusCode).toBe(400);
    }
    const injected = await app.inject({
      method: 'POST',
      url,
      headers: owner,
      payload: { ...payload, userId },
    });
    expect(injected.statusCode).toBe(400);
    const created = await create(payload.slug);
    expect(created.statusCode).toBe(201);
    const { id } = created.json();
    expect(created.json()).toMatchObject({
      role: 'owner',
      permissions: expect.arrayContaining(['organization:update']),
    });
    expect((await create(payload.slug)).statusCode).toBe(409);
    const second = await create(crypto.randomUUID());
    const list = async (headers: typeof owner) => (await app.inject({ url, headers })).json();
    expect((await list(owner)).activeOrganizationId).toBe(second.json().id);
    const activate = (headers: typeof owner) =>
      app.inject({ method: 'PUT', url: url + '/active', headers, payload: { organizationId: id } });
    expect((await activate(owner)).statusCode).toBe(200);
    expect((await list(owner)).activeOrganizationId).toBe(id);

    const rename = (slug: string) =>
      app.inject({ method: 'PATCH', url: url + '/' + id, headers: other, payload: { slug } });
    expect((await list(other)).organizations).toEqual([]);
    expect((await activate(other)).statusCode).toBe(404);
    expect((await rename('another')).statusCode).toBe(404);
    const memberId = crypto.randomUUID();
    await app.db
      .insert(members)
      .values({ id: memberId, organizationId: id, userId, createdAt: new Date() });
    expect((await activate(other)).json().permissions).toEqual([
      'organization:read',
      'member:read',
    ]);
    expect((await rename('another')).statusCode).toBe(403);
    await app.db.update(members).set({ role: 'admin' }).where(eq(members.id, memberId));
    expect((await rename(second.json().slug)).statusCode).toBe(409);
    const slug = crypto.randomUUID();
    expect((await rename(slug)).statusCode).toBe(200);
    expect((await rename(slug)).statusCode).toBe(200);
    const lookup = () => app.inject({ url: url + '/by-slug/' + slug, headers: other });
    expect((await lookup()).json().id).toBe(id);
    const events = await app.db
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.organizationId, id));
    expect(events.map((e) => e.action).sort()).toEqual([
      'member.added',
      'organization.created',
      'organization.updated',
    ]);
    expect(events.find((e) => e.action === 'organization.updated')).toMatchObject({
      actorUserId: userId,
      details: { changedFields: ['slug'] },
    });
    await app.db.delete(members).where(eq(members.id, memberId));
    expect((await lookup()).statusCode).toBe(404);
    expect(await list(other)).toMatchObject({ activeOrganizationId: null, organizations: [] });
  },
);
