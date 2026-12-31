import { expect, test } from 'vite-plus/test';
import { toAuditRow } from './events.ts';

const context = { organizationId: 'org', actorUserId: 'actor' };

test('records the affected member separately from the actor and keeps both roles', () => {
  const details = {
    memberId: 'membership',
    userId: 'subject',
    previousRole: 'member',
    newRole: 'admin',
  } as const;
  const action = 'member.role_changed';
  expect(toAuditRow({ ...context, action, ...details })).toEqual({ ...context, action, details });
});

test('correlates invitation events without storing the acceptance credential', () => {
  const invitation = { ...context, invitationId: 'secret-invitation-id', role: 'member' } as const;
  const created = toAuditRow({ ...invitation, action: 'invitation.created' });
  const accepted = toAuditRow({ ...invitation, action: 'invitation.accepted' });
  expect(created.details).toEqual({
    role: 'member',
    invitationRef: expect.stringMatching(/^[a-f0-9]{64}$/),
  });
  expect(accepted.details).toEqual(created.details);
  expect(JSON.stringify(created)).not.toContain(invitation.invitationId);
});

test('rejects unrelated fields instead of copying request data into the audit log', () => {
  const input = { ...context, action: 'organization.created', token: 'private' } as const;
  expect(() => toAuditRow(input)).toThrow();
});

test('requires an actor and an organization', () => {
  expect(() =>
    toAuditRow({ ...context, actorUserId: '', action: 'organization.created' }),
  ).toThrow();
  expect(() =>
    toAuditRow({ ...context, organizationId: '', action: 'organization.created' }),
  ).toThrow();
});

test('only records which organization settings changed', () => {
  const row = toAuditRow({ ...context, action: 'organization.updated', changedFields: ['slug'] });
  expect(row.details).toEqual({ changedFields: ['slug'] });
  expect(() =>
    toAuditRow({ ...context, action: 'organization.updated', changedFields: [] }),
  ).toThrow();
});
