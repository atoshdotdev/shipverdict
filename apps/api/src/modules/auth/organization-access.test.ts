import { expect, onTestFinished, test, vi } from 'vite-plus/test';
import { createDatabase } from '../../database/index.ts';
import { canInOrganization, type OrganizationAction } from './organization-access.ts';

function setup(role: string) {
  const db = createDatabase('postgresql://localhost/test');
  onTestFinished(() => db.$client.end());
  const actor = {
    id: 'actor',
    userId: 'user',
    organizationId: 'org',
    role,
    suspendedAt: null,
    createdAt: new Date(),
  };
  const members = vi.spyOn(db.query.members, 'findFirst').mockResolvedValue(actor);
  const invitations = vi.spyOn(db.query.invitations, 'findFirst');
  const can = (request: OrganizationAction) => canInOrganization(db, 'user', 'org', request);
  return { actor, members, invitations, can };
}

test.each([
  ['member', false, false],
  ['admin', true, false],
  ['owner', true, true],
] as const)('%s organization permissions', async (role, managesMembers, managesAdmins) => {
  const { can, invitations } = setup(role);
  expect(await can({ action: 'organization:read' })).toBe(true);
  expect(await can({ action: 'member:read' })).toBe(true);
  expect(await can({ action: 'organization:update' })).toBe(managesMembers);
  expect(await can({ action: 'auditLog:read' })).toBe(managesMembers);
  expect(await can({ action: 'invitation:create', role: 'member' })).toBe(managesMembers);
  expect(await can({ action: 'invitation:create', role: 'admin' })).toBe(managesAdmins);

  for (const invitationRole of ['member', 'admin']) {
    invitations.mockResolvedValue({
      id: 'invite',
      organizationId: 'org',
      inviterId: 'other',
      email: 'test@example.com',
      role: invitationRole,
      status: 'pending',
      createdAt: new Date(),
      expiresAt: new Date(),
    });
    expect(await can({ action: 'invitation:cancel', invitationId: 'invite' })).toBe(
      invitationRole === 'member' ? managesMembers : managesAdmins,
    );
  }
});

test.each([
  ['member', 'member', false],
  ['admin', 'member', true],
  ['admin', 'admin', false],
  ['admin', 'owner', false],
  ['owner', 'member', true],
  ['owner', 'admin', true],
  ['owner', 'owner', true],
  ['owner', 'unknown', false],
] as const)('%s managing a target with role %s', async (role, targetRole, allowed) => {
  const { actor, members, can } = setup(role);
  members.mockResolvedValue({ ...actor, id: 'target', userId: 'other', role: targetRole });
  for (const action of ['member:delete', 'member:suspend', 'member:reactivate'] as const) {
    members.mockResolvedValueOnce(actor);
    expect(await can({ action, memberId: 'target' })).toBe(allowed);
  }
  members.mockResolvedValueOnce(actor);
  expect(await can({ action: 'member:update', memberId: 'target', role: 'admin' })).toBe(
    allowed && role === 'owner',
  );
});

test.each(['unknown', 'owner,member', 'constructor', '__proto__'])(
  'denies invalid membership role %s',
  async (role) => {
    expect(await setup(role).can({ action: 'organization:read' })).toBe(false);
  },
);

test('checks current membership in the specified organization on every call', async () => {
  const { members, can } = setup('owner');
  expect(await can({ action: 'organization:update' })).toBe(true);
  members.mockResolvedValue(undefined);
  expect(await can({ action: 'organization:update' })).toBe(false);
  expect(members).toHaveBeenLastCalledWith(
    expect.objectContaining({ where: { userId: 'user', organizationId: 'org' } }),
  );
});

test('denies member and invitation targets outside the organization', async () => {
  const { actor, members, invitations, can } = setup('owner');
  members.mockResolvedValueOnce(actor).mockResolvedValueOnce(undefined);
  expect(await can({ action: 'member:delete', memberId: 'foreign' })).toBe(false);
  expect(members).toHaveBeenLastCalledWith(
    expect.objectContaining({ where: { id: 'foreign', organizationId: 'org' } }),
  );
  invitations.mockResolvedValue(undefined);
  expect(await can({ action: 'invitation:cancel', invitationId: 'foreign' })).toBe(false);
  expect(invitations).toHaveBeenCalledWith(
    expect.objectContaining({ where: { id: 'foreign', organizationId: 'org' } }),
  );
});

test('suspended owners lose access even with an existing session', async () => {
  const { actor, members, can } = setup('owner');
  members.mockResolvedValue({ ...actor, suspendedAt: new Date() });
  expect(await can({ action: 'organization:read' })).toBe(false);
});
