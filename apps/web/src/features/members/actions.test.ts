import type { Member } from '@shipverdict/contracts';
import { expect, test } from 'vite-plus/test';
import { memberChanges, invitationReference } from './actions';

const member: Member = {
  id: 'membership',
  userId: 'account',
  name: 'Test',
  role: 'owner',
  isSelf: true,
  suspended: false,
  allowedActions: [],
};

test('protected owners have no controls and leaving sends no target ID', () => {
  expect(memberChanges(member)).toEqual([]);
  expect(memberChanges({ ...member, allowedActions: ['member:leave'] })).toEqual([
    { action: 'member:leave' },
  ]);
});

test('only the actions returned for this member can be selected', () => {
  expect(
    memberChanges({
      ...member,
      isSelf: false,
      suspended: true,
      allowedActions: ['member:reactivate'],
    }),
  ).toEqual([{ action: 'member:reactivate', memberId: member.id }]);
});

test('role changes target the membership and exclude the current role', () => {
  expect(
    memberChanges({ ...member, isSelf: false, role: 'admin', allowedActions: ['member:update'] }),
  ).toEqual([
    { action: 'member:update', memberId: member.id, role: 'owner' },
    { action: 'member:update', memberId: member.id, role: 'member' },
  ]);
});

test('only a complete invitation ID is accepted from a link fragment', () => {
  const id = crypto.randomUUID();
  expect(invitationReference(id)).toBe(id);
  for (const value of ['', 'invitations', '/' + id, id + '?extra=1', id + '#other']) {
    expect(invitationReference(value)).toBeUndefined();
  }
});
