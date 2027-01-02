import { eq } from 'drizzle-orm';
import { expect, test } from 'vite-plus/test';
import { auditEvents } from '../src/modules/audit/schema.ts';
import { members } from '../src/modules/auth/schema.ts';
import { signIn } from './helpers/sign-in.ts';
import { startApp } from './helpers/start-app.ts';

const databaseUrl = process.env.SHIPVERDICT_TEST_DATABASE_URL;

test('audit history requires a session and has no write endpoint', async () => {
  const app = await startApp();
  const url = '/api/organizations/org/audit-events';
  expect((await app.inject(url)).statusCode).toBe(401);
  for (const method of ['POST', 'PATCH', 'DELETE'] as const)
    expect((await app.inject({ url, method })).statusCode).toBe(404);
});

test.skipIf(!databaseUrl)(
  'audit pages isolate tenants, break timestamp ties and recheck access on each request',
  async () => {
    const app = await startApp({ databaseUrl });
    const actorUserId = crypto.randomUUID();
    const owner = await signIn(app, actorUserId);
    const userId = crypto.randomUUID();
    const other = await signIn(app, userId);
    async function create() {
      const response = await app.inject({
        method: 'POST',
        url: '/api/organizations',
        headers: owner,
        payload: { name: 'Test', slug: crypto.randomUUID() },
      });
      return response.json<{ id: string }>().id;
    }
    const organizationId = await create();
    const foreign = await create();
    const url = '/api/organizations/' + organizationId + '/audit-events';
    const get = (headers: typeof owner, query = '') => app.inject({ url: url + query, headers });
    const [outside] = await app.db
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.organizationId, foreign));
    expect((await get(other)).statusCode).toBe(404);
    expect((await get(owner, '?limit=101')).statusCode).toBe(400);
    expect((await get(owner, '?cursor=' + outside.id)).statusCode).toBe(400);

    const memberId = crypto.randomUUID();
    await app.db
      .insert(members)
      .values({ id: memberId, userId, organizationId, createdAt: new Date() });
    const update = (values: { role?: string; suspendedAt?: Date }) =>
      app.db.update(members).set(values).where(eq(members.id, memberId));
    expect((await get(other)).statusCode).toBe(403);
    await update({ role: 'admin' });
    const ids = [crypto.randomUUID(), crypto.randomUUID()].sort().reverse();
    const createdAt = new Date('2099-01-01T00:00:00.123Z');
    await app.db.insert(auditEvents).values(
      ids.map((id) => ({
        id,
        createdAt,
        organizationId,
        actorUserId,
        action: 'member.role_changed' as const,
        details: { memberId, userId, previousRole: 'member' as const, newRole: 'admin' as const },
      })),
    );
    const first = await get(other, '?limit=1');
    expect(first.headers['cache-control']).toBe('private, no-store');
    expect(first.json()).toMatchObject({
      events: [
        {
          id: ids[0],
          actorUserId,
          userId,
          userName: 'Test',
          previousRole: 'member',
          newRole: 'admin',
        },
      ],
      nextCursor: ids[0],
    });
    const rest = await get(owner, '?cursor=' + ids[0]);
    const page = rest.json<{
      events: { id: string; action: string }[];
      nextCursor: string | null;
    }>();
    expect(page.nextCursor).toBeNull();
    expect(page.events[0].id).toBe(ids[1]);
    expect(
      page.events
        .slice(1)
        .map((event) => event.action)
        .sort(),
    ).toEqual(['member.added', 'organization.created']);
    expect(rest.body).not.toContain(foreign);
    await update({ role: 'member' });
    expect((await get(other, '?cursor=' + ids[0])).statusCode).toBe(403);
    await update({ role: 'admin', suspendedAt: new Date() });
    expect((await get(other)).statusCode).toBe(404);
  },
);
