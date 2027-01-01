import { expect, test, vi } from 'vite-plus/test';
import { createInvitationService, InvitationForbidden, InvitationUnavailable } from './service.ts';
import type { InvitationTransaction } from './repository.ts';

const user = { id: 'user', email: 'test@example.test', emailVerified: true };
const invitation = {
  id: crypto.randomUUID(),
  email: user.email,
  role: 'member',
  status: 'pending',
  organizationId: 'org',
  inviterId: 'owner',
  createdAt: new Date(),
  expiresAt: new Date(Date.now() + 60000),
};
function setup(changes: Partial<typeof invitation> = {}) {
  const tx = {
    managerRole: vi.fn().mockResolvedValue('admin'),
    isMember: vi.fn().mockResolvedValue(false),
    hasPending: vi.fn().mockResolvedValue(false),
    list: vi.fn().mockResolvedValue([invitation, { ...invitation, role: 'admin' }]),
    lockInvitation: vi.fn().mockResolvedValue({
      invitation: { ...invitation, ...changes },
      organizationName: 'Example',
      organizationSlug: 'example',
    }),
    close: vi.fn(),
    insert: vi.fn(),
    addMember: vi.fn().mockResolvedValue(true),
    record: vi.fn(),
  } satisfies InvitationTransaction;
  const service = createInvitationService(
    { transaction: (work) => work(tx) },
    'https://example.test',
    3600,
  );
  return { tx, service };
}

test('admins only see regular invitations and cannot issue or replace administrator grants', async () => {
  const { service, tx } = setup({ role: 'admin' });
  expect((await service.list('actor', 'org')).invitations.map((row) => row.role)).toEqual([
    'member',
  ]);
  await expect(
    service.create('actor', 'org', { email: user.email, role: 'admin' }),
  ).rejects.toThrow(InvitationForbidden);
  await expect(service.resend('actor', 'org', invitation.id)).rejects.toThrow(InvitationForbidden);
  expect(tx.close).not.toHaveBeenCalled();
  expect(tx.insert).not.toHaveBeenCalled();
});

test.each([
  { status: 'accepted' },
  { status: 'rejected' },
  { status: 'canceled' },
  { role: 'owner' },
  { expiresAt: new Date(0) },
  { email: 'other@example.test' },
])('rejects unavailable invitations %o', async (changes) => {
  const { service, tx } = setup(changes);
  await expect(service.accept(user, invitation.id)).rejects.toThrow(InvitationUnavailable);
  await expect(service.decline(user, invitation.id)).rejects.toThrow(InvitationUnavailable);
  expect(tx.addMember).not.toHaveBeenCalled();
  expect(tx.close).not.toHaveBeenCalled();
});

test('the configured lifetime applies to new invitations and preserves stored expiry dates', async () => {
  const { service, tx } = setup();
  const existing = await service.preview(user, invitation.id);
  expect(existing.expiresAt).toBe(invitation.expiresAt.toISOString());
  await service.create('actor', 'org', { email: user.email, role: 'member' });
  const [{ createdAt, expiresAt }] = tx.insert.mock.calls[0];
  expect(expiresAt.getTime() - createdAt.getTime()).toBe(3600000);
});

test('resend replaces the old credential using the configured lifetime', async () => {
  const { service, tx } = setup();
  const next = await service.resend('actor', 'org', invitation.id);
  expect(tx.close).toHaveBeenCalledWith(invitation.id, 'canceled');
  expect(next.id).not.toBe(invitation.id);
  expect(next).toMatchObject({
    role: 'member',
    email: user.email,
    link: 'https://example.test/invitations#' + next.id,
  });
  const [{ createdAt, expiresAt }] = tx.insert.mock.calls[0];
  expect(expiresAt.getTime() - createdAt.getTime()).toBe(3600000);
});

test('acceptance uses the stored role and verified identity, and records both events', async () => {
  const { service, tx } = setup({ role: 'admin' });
  const result = await service.accept(user, invitation.id);
  expect(tx.addMember).toHaveBeenCalledWith(
    expect.objectContaining({
      id: result.memberId,
      userId: user.id,
      organizationId: 'org',
      role: 'admin',
    }),
  );
  expect(tx.record.mock.calls.map(([event]) => event.action)).toEqual([
    'invitation.accepted',
    'member.added',
  ]);
});
