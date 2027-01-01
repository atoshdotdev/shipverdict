import { expect, test, vi } from 'vite-plus/test';
import {
  createMemberService,
  MembershipConflict,
  MembershipForbidden,
  MembershipUnavailable,
} from './service.ts';
import type { MemberTransaction } from './repository.ts';

const session = { userId: 'actor', createdAt: new Date() };
const member = { id: 'target', userId: 'other', role: 'member', suspendedAt: null };
function setup(role = 'owner') {
  const actor = { id: 'self', userId: session.userId, role, suspendedAt: null };
  const tx = {
    actor: vi.fn<MemberTransaction['actor']>().mockResolvedValue(actor),
    target: vi.fn<MemberTransaction['target']>().mockResolvedValue(member),
    list: vi.fn<MemberTransaction['list']>().mockResolvedValue([
      { ...actor, name: 'Self' },
      { ...member, name: 'Other' },
    ]),
    activeOwners: vi.fn().mockResolvedValue(1),
    clearSelection: vi.fn(),
    remove: vi.fn(),
    update: vi.fn(),
    record: vi.fn(),
  } satisfies MemberTransaction;
  const service = createMemberService({ transaction: (_org, _write, work) => work(tx) });
  return { service, tx };
}

test('list actions match the caller and hide the last owner departure', async () => {
  const { service } = setup();
  const { members } = await service.list('org', session.userId, { limit: 50 });
  expect(members[0]).toMatchObject({ isSelf: true, allowedActions: [] });
  expect(members[1].allowedActions).toEqual(['member:suspend', 'member:delete', 'member:update']);
});

test.each(['member:suspend', 'member:delete', 'member:update'] as const)(
  'protects the last owner against %s',
  async (action) => {
    const { service, tx } = setup();
    tx.target.mockResolvedValue({ ...member, role: 'owner', id: 'self', userId: session.userId });
    await expect(
      service.change('org', session, { action, memberId: 'self', role: 'member' }),
    ).rejects.toThrow(MembershipConflict);
    expect(tx.record).not.toHaveBeenCalled();
  },
);

test('an administrator cannot suspend another administrator', async () => {
  const { service, tx } = setup('admin');
  tx.target.mockResolvedValue({ ...member, role: 'admin' });
  await expect(
    service.change('org', session, { action: 'member:suspend', memberId: member.id }),
  ).rejects.toThrow(MembershipForbidden);
  expect(tx.update).not.toHaveBeenCalled();
});

test('ownership changes require a recent sign-in', async () => {
  const { service, tx } = setup();
  await expect(
    service.change(
      'org',
      { ...session, createdAt: new Date(0) },
      { action: 'member:update', memberId: member.id, role: 'owner' },
    ),
  ).rejects.toThrow(MembershipForbidden);
  expect(tx.update).not.toHaveBeenCalled();
});

test('suspended actors cannot read or change memberships', async () => {
  const { service, tx } = setup();
  tx.actor.mockResolvedValue({ ...member, suspendedAt: new Date() });
  await expect(service.list('org', session.userId, { limit: 10 })).rejects.toThrow(
    MembershipUnavailable,
  );
  await expect(service.change('org', session, { action: 'member:leave' })).rejects.toThrow(
    MembershipUnavailable,
  );
  expect(tx.remove).not.toHaveBeenCalled();
});

test('leaving removes only the caller and records their identity', async () => {
  const { service, tx } = setup('member');
  await service.change('org', session, { action: 'member:leave' });
  expect(tx.remove).toHaveBeenCalledWith('self');
  expect(tx.clearSelection).toHaveBeenCalledWith(session.userId);
  expect(tx.record).toHaveBeenCalledWith(
    expect.objectContaining({ action: 'member.left', memberId: 'self', userId: session.userId }),
  );
});
