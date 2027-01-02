import { expect, test, vi } from 'vite-plus/test';
import type { AuditReader } from './repository.ts';
import { createAuditService } from './service.ts';

function setup(role: string | undefined) {
  const list = vi.fn<AuditReader['list']>().mockResolvedValue([]);
  const service = createAuditService({
    read: (_, work) => work({ activeRole: async () => role, list }),
  });
  return { service, list };
}

test('denies unauthorized history requests before reading any events', async () => {
  for (const role of [undefined, 'unknown', 'member']) {
    const { service, list } = setup(role);
    expect(await service.list('org', 'actor', { limit: 1 })).toEqual({
      error: role === 'member' ? 'forbidden' : 'unavailable',
    });
    expect(list).not.toHaveBeenCalled();
  }
});

test('both privileged roles can read an empty history', async () => {
  for (const role of ['owner', 'admin']) {
    const { service } = setup(role);
    expect(await service.list('org', 'actor', { limit: 1 })).toEqual({
      events: [],
      nextCursor: null,
    });
  }
});

test('history returns only the public fields for the recorded action', async () => {
  const { service, list } = setup('admin');
  const id = crypto.randomUUID();
  const invitationRef = 'a'.repeat(64);
  list.mockResolvedValueOnce([
    {
      id,
      actorUserId: 'actor',
      actorName: 'Reviewer',
      userName: null,
      action: 'invitation.created',
      createdAt: new Date(0),
      details: {
        role: 'member',
        invitationRef,
        invitationId: crypto.randomUUID(),
        email: 'private@example.test',
      },
    },
  ]);
  expect(await service.list('org', 'actor', { limit: 2 })).toEqual({
    events: [
      {
        id,
        organizationId: 'org',
        actorUserId: 'actor',
        actorName: 'Reviewer',
        action: 'invitation.created',
        role: 'member',
        invitationRef,
        createdAt: new Date(0).toISOString(),
      },
    ],
    nextCursor: null,
  });
});
