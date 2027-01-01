import { eq } from 'drizzle-orm';
import { expect, test } from 'vite-plus/test';
import { auditEvents } from '../src/modules/audit/schema.ts';
import { invitations, members } from '../src/modules/auth/schema.ts';
import { signIn } from './helpers/sign-in.ts';
import { startApp } from './helpers/start-app.ts';

const databaseUrl = process.env.SHIPVERDICT_TEST_DATABASE_URL;

test.each([
  [undefined, 604800],
  ['300', 300],
  ['2592000', 2592000],
] as const)(
  'loads invitation lifetime %s in seconds',
  async (invitationLifetimeSeconds, expected) => {
    const app = await startApp({ invitationLifetimeSeconds });
    expect(app.config.ORGANIZATION_INVITATION_EXPIRES_IN_SECONDS).toBe(expected);
  },
);

test.each(['299', '2592001', '300.5', 'invalid'])(
  'rejects invalid lifetime %s at startup',
  async (invitationLifetimeSeconds) => {
    await expect(startApp({ invitationLifetimeSeconds })).rejects.toThrow(
      'ORGANIZATION_INVITATION_EXPIRES_IN_SECONDS',
    );
  },
);

test('invitation actions require a session', async () => {
  const app = await startApp();
  const result = await app.inject({
    method: 'POST',
    url: '/api/invitations/accept',
    payload: { invitationId: crypto.randomUUID() },
  });
  expect(result.statusCode).toBe(401);
});

async function setup() {
  const app = await startApp({ databaseUrl, invitationLifetimeSeconds: '3600' });
  const owner = await signIn(app, crypto.randomUUID());
  const createOrg = async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/organizations',
      headers: owner,
      payload: { name: 'Test', slug: crypto.randomUUID() },
    });
    return response.json().id as string;
  };
  const organizationId = await createOrg();
  const base = '/api/organizations/' + organizationId + '/invitations';
  const post = (url: string, payload: object, headers = owner) =>
    app.inject({ method: 'POST', url, headers, payload });
  const invite = (userId: string, role = 'member') =>
    post(base, { email: userId + '@EXAMPLE.TEST', role });
  const respond = (action: string, invitationId: string, headers: typeof owner) =>
    post('/api/invitations/' + action, { invitationId }, headers);
  return { app, owner, createOrg, organizationId, base, post, invite, respond };
}

test.skipIf(!databaseUrl)(
  'a new verified account can accept exactly once even with concurrent requests',
  async () => {
    const { app, owner, organizationId, base, invite, respond } = await setup();
    const id = crypto.randomUUID();
    const issued = await Promise.all([invite(id, 'admin'), invite(id, 'admin')]);
    expect(issued.map((r) => r.statusCode).sort((a, b) => a - b)).toEqual([201, 409]);
    const invitation = issued.find((r) => r.statusCode === 201)?.json();
    expect(invitation.link).toBe('http://localhost/invitations#' + invitation.id);
    const [stored] = await app.db
      .select()
      .from(invitations)
      .where(eq(invitations.id, invitation.id));
    expect(stored.expiresAt.getTime() - stored.createdAt.getTime()).toBe(3600000);
    expect((await respond('preview', invitation.id, owner)).statusCode).toBe(404);
    const recipient = await signIn(app, id);
    const preview = await respond('preview', invitation.id, recipient);
    expect(preview.json()).toMatchObject({
      organizationId,
      role: 'admin',
      email: id + '@example.test',
    });
    expect(preview.headers['cache-control']).toContain('no-store');
    const attempts = await Promise.all([
      respond('accept', invitation.id, recipient),
      respond('accept', invitation.id, recipient),
    ]);
    expect(attempts.map((r) => r.statusCode).sort((a, b) => a - b)).toEqual([200, 404]);
    expect((await invite(id)).statusCode).toBe(409);
    expect((await app.inject({ url: base, headers: owner })).json().invitations).toEqual([]);
    const joined = await app.db.select().from(members).where(eq(members.userId, id));
    expect(joined).toMatchObject([{ organizationId, role: 'admin' }]);
    const log = await app.db.select().from(auditEvents).where(eq(auditEvents.actorUserId, id));
    expect(log.map((e) => e.action).sort()).toEqual(['invitation.accepted', 'member.added']);
    expect(JSON.stringify(log)).not.toContain(invitation.id);
  },
);

test.skipIf(!databaseUrl)(
  'expired, replaced, declined and revoked invitations cannot be accepted',
  async () => {
    const { app, base, createOrg, post, invite, respond } = await setup();
    const id = crypto.randomUUID();
    const recipient = await signIn(app, id);
    const original = (await invite(id)).json();
    const foreign = '/api/organizations/' + (await createOrg()) + '/invitations/revoke';
    expect((await post(foreign, { invitationId: original.id })).statusCode).toBe(404);
    await app.db
      .update(invitations)
      .set({ expiresAt: new Date(0) })
      .where(eq(invitations.id, original.id));
    expect((await respond('accept', original.id, recipient)).statusCode).toBe(404);
    const replacement = (await post(base + '/resend', { invitationId: original.id })).json();
    expect(replacement.id).not.toBe(original.id);
    expect((await respond('decline', replacement.id, recipient)).statusCode).toBe(200);
    expect((await respond('accept', replacement.id, recipient)).statusCode).toBe(404);
    const next = (await invite(id)).json();
    const fresh = (await post(base + '/resend', { invitationId: next.id })).json();
    expect((await respond('accept', next.id, recipient)).statusCode).toBe(404);
    expect((await post(base + '/revoke', { invitationId: fresh.id })).statusCode).toBe(200);
    expect((await respond('accept', fresh.id, recipient)).statusCode).toBe(404);
    expect(await app.db.select().from(members).where(eq(members.userId, id))).toEqual([]);
  },
);

test.skipIf(!databaseUrl)(
  'invitation access respects verification and the current manager role',
  async () => {
    const { app, base, organizationId, invite, respond, post } = await setup();
    const id = crypto.randomUUID();
    const recipient = await signIn(app, id, false);
    expect((await invite(id, 'owner')).statusCode).toBe(400);
    const pending = (await invite(id, 'admin')).json();
    expect((await respond('accept', pending.id, recipient)).statusCode).toBe(403);
    const managerId = crypto.randomUUID();
    const manager = await signIn(app, managerId);
    const membership = crypto.randomUUID();
    await app.db.insert(members).values({
      id: membership,
      organizationId,
      userId: managerId,
      role: 'admin',
      createdAt: new Date(),
    });
    const list = () => app.inject({ url: base, headers: manager });
    expect((await list()).json().invitations).toEqual([]);
    expect((await post(base + '/revoke', { invitationId: pending.id }, manager)).statusCode).toBe(
      403,
    );
    await app.db.delete(members).where(eq(members.id, membership));
    expect((await list()).statusCode).toBe(404);
  },
);
