import { eq } from 'drizzle-orm';
import { expect, test } from 'vite-plus/test';
import { auditEvents } from '../src/modules/audit/schema.ts';
import { members } from '../src/modules/auth/schema.ts';
import { signIn } from './helpers/sign-in.ts';
import { startApp } from './helpers/start-app.ts';

const databaseUrl = process.env.SHIPVERDICT_TEST_DATABASE_URL;

async function setup() {
  const app = await startApp({ databaseUrl });
  const owner = await signIn(app, crypto.randomUUID());
  const userId = crypto.randomUUID();
  const other = await signIn(app, userId);
  const create = async (headers: typeof owner) => {
    const slug = crypto.randomUUID();
    const response = await app.inject({
      method: 'POST',
      url: '/api/organizations',
      headers,
      payload: { name: 'Example', slug },
    });
    return response.json<{ id: string; slug: string }>();
  };
  const org = await create(owner);
  const url = '/api/organizations/' + org.id;
  const memberId = crypto.randomUUID();
  await app.db
    .insert(members)
    .values({ id: memberId, organizationId: org.id, userId, createdAt: new Date() });
  const change = (headers: typeof owner, payload: object) =>
    app.inject({ method: 'POST', url: url + '/members/actions', headers, payload });
  const list = (headers: typeof owner, query = '') =>
    app.inject({ url: url + '/members' + query, headers });
  return { app, owner, other, memberId, change, list, org, url, create };
}

test.skipIf(!databaseUrl)(
  'suspension and removal revoke existing sessions only in the affected organization',
  async () => {
    const { app, owner, other, memberId, change, list, org, url, create } = await setup();
    const independent = await create(other);
    const get = (path: string) => app.inject({ url: path, headers: other });
    const activate = () =>
      app.inject({
        url: '/api/organizations/active',
        method: 'PUT',
        headers: other,
        payload: { organizationId: org.id },
      });
    const first = (await list(owner, '?limit=1')).json();
    const second = (await list(owner, '?limit=1&cursor=' + first.nextCursor)).json();
    expect(second.nextCursor).toBeNull();
    expect(first.members[0].id).not.toBe(second.members[0].id);
    const foreign = (await get('/api/organizations/' + independent.id + '/members')).json()
      .members[0];
    expect(
      (await change(owner, { action: 'member:delete', memberId: foreign.id })).statusCode,
    ).toBe(404);
    expect(
      (await change(other, { action: 'member:update', memberId, role: 'admin' })).statusCode,
    ).toBe(403);
    expect(
      (await change(owner, { action: 'member:update', memberId, role: 'admin' })).statusCode,
    ).toBe(200);
    expect((await activate()).statusCode).toBe(200);
    expect((await get(url + '/invitations')).statusCode).toBe(200);
    expect((await change(owner, { action: 'member:suspend', memberId })).statusCode).toBe(200);
    expect((await list(other)).statusCode).toBe(404);
    expect((await get(url + '/invitations')).statusCode).toBe(404);
    expect((await activate()).statusCode).toBe(404);
    expect((await get('/api/organizations')).json()).toMatchObject({
      activeOrganizationId: null,
      organizations: [{ id: independent.id }],
    });
    expect((await change(owner, { action: 'member:reactivate', memberId })).statusCode).toBe(200);
    expect((await activate()).json().role).toBe('admin');
    expect((await change(owner, { action: 'member:delete', memberId })).statusCode).toBe(200);
    expect((await get('/api/organizations/by-slug/' + org.slug)).statusCode).toBe(404);
    expect((await list(other)).statusCode).toBe(404);
    const events = await app.db
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.organizationId, org.id));
    expect(events.map((e) => e.action)).toEqual(
      expect.arrayContaining([
        'member.role_changed',
        'member.suspended',
        'member.reactivated',
        'member.removed',
      ]),
    );
  },
);

test.skipIf(!databaseUrl)('only one of two concurrent owner departures can succeed', async () => {
  const { app, owner, other, memberId, change, org } = await setup();
  const leave = { action: 'member:leave' };
  expect((await change(owner, leave)).statusCode).toBe(409);
  expect(
    (await change(owner, { action: 'member:update', memberId, role: 'owner' })).statusCode,
  ).toBe(200);
  const results = await Promise.all([change(owner, leave), change(other, leave)]);
  expect(results.map((r) => r.statusCode).sort((a, b) => a - b)).toEqual([200, 409]);
  const remaining = await app.db.select().from(members).where(eq(members.organizationId, org.id));
  expect(remaining).toMatchObject([{ role: 'owner', suspendedAt: null }]);
  const events = await app.db
    .select()
    .from(auditEvents)
    .where(eq(auditEvents.organizationId, org.id));
  expect(events.filter((e) => e.action === 'member.left')).toHaveLength(1);
});
