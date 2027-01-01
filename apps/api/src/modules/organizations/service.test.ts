import { expect, test, vi } from 'vite-plus/test';
import type { OrganizationRepository, OrganizationTransaction } from './repository.ts';
import { createOrganizationService, SessionExpired } from './service.ts';

const session = { id: 'session', userId: 'user', activeOrganizationId: 'org' };
const input = { name: 'Example', slug: 'example' };
const row = { ...input, id: 'org', role: 'admin' };

function setup(canCreate = true) {
  const tx = {
    lockMembership: vi.fn<OrganizationTransaction['lockMembership']>().mockResolvedValue(row),
    insertOrganization: vi.fn<OrganizationTransaction['insertOrganization']>(),
    insertMember: vi.fn<OrganizationTransaction['insertMember']>(),
    setActive: vi.fn<OrganizationTransaction['setActive']>().mockResolvedValue(true),
    updateOrganization: vi.fn<OrganizationTransaction['updateOrganization']>(),
    recordAuditEvent: vi.fn<OrganizationTransaction['recordAuditEvent']>(),
  };
  const repository: OrganizationRepository = {
    listForUser: async () => [row],
    findBySlug: async () => row,
    transaction: (work) => work(tx),
  };
  return { service: createOrganizationService(repository, canCreate), tx };
}

test('disabled creation is enforced by the service before writing', async () => {
  const { service, tx } = setup(false);
  expect(await service.create(session, input)).toBe('forbidden');
  expect(tx.insertOrganization).not.toHaveBeenCalled();
});

test('creation assigns the signed-in user ownership and records both changes', async () => {
  const { service, tx } = setup();
  const org = await service.create(session, input);
  expect.assert(org !== 'forbidden');
  expect(tx.insertMember).toHaveBeenCalledWith(
    expect.objectContaining({
      organizationId: org.id,
      userId: session.userId,
      role: 'owner',
    }),
  );
  expect(tx.setActive).toHaveBeenCalledWith(session.id, session.userId, org.id);
  expect(tx.recordAuditEvent.mock.calls.map(([event]) => event.action)).toEqual([
    'organization.created',
    'member.added',
  ]);
});

test('a session that expires during creation aborts the transaction callback', async () => {
  const { service, tx } = setup();
  tx.setActive.mockResolvedValue(false);
  await expect(service.create(session, input)).rejects.toThrow(SessionExpired);
  expect(tx.recordAuditEvent).not.toHaveBeenCalled();
});

test('missing membership prevents organization activation', async () => {
  const { service, tx } = setup();
  tx.lockMembership.mockResolvedValue(undefined);
  expect(await service.activate(session, row.id)).toBeUndefined();
  expect(tx.setActive).not.toHaveBeenCalled();
});

test('a regular member cannot rename an organization', async () => {
  const { service, tx } = setup();
  tx.lockMembership.mockResolvedValue({ ...row, role: 'member' });
  expect(await service.update(session.userId, row.id, { name: 'Changed' })).toBe('forbidden');
  expect(tx.updateOrganization).not.toHaveBeenCalled();
  expect(tx.recordAuditEvent).not.toHaveBeenCalled();
});

test('an administrator only writes and audits actual changes', async () => {
  const { service, tx } = setup();
  await service.update(session.userId, row.id, input);
  await service.update(session.userId, row.id, { name: 'Changed' });
  expect(tx.updateOrganization).toHaveBeenCalledExactlyOnceWith(row.id, {
    ...input,
    name: 'Changed',
  });
  expect(tx.recordAuditEvent).toHaveBeenCalledExactlyOnceWith({
    action: 'organization.updated',
    actorUserId: session.userId,
    organizationId: row.id,
    changedFields: ['name'],
  });
});
