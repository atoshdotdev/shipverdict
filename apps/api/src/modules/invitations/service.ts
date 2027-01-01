import { randomUUID } from 'node:crypto';
import type { CreateInvitation, Invitation } from '@shipverdict/contracts';
import { canManageInvitation } from '../auth/organization-access.ts';
import type { InvitationRepository, InvitationTransaction } from './repository.ts';

type Recipient = { id: string; email: string; emailVerified: boolean };
type Row = Awaited<ReturnType<InvitationTransaction['list']>>[number];

export class InvitationUnavailable extends Error {}
export class InvitationForbidden extends Error {}
export class InvitationConflict extends Error {}

function validRole(row: Row): row is Row & { role: CreateInvitation['role'] } {
  return row.role === 'member' || row.role === 'admin';
}

async function manager(
  tx: InvitationTransaction,
  organizationId: string,
  actorId: string,
  write: boolean,
) {
  const role = await tx.managerRole(organizationId, actorId, write);

  if (!role) throw new InvitationUnavailable();

  if (!canManageInvitation(role, 'member', 'create')) throw new InvitationForbidden();

  return role;
}

async function pending(tx: InvitationTransaction, id: string, organizationId?: string) {
  const row = await tx.lockInvitation(id, organizationId);

  if (!row || row.invitation.status !== 'pending' || !validRole(row.invitation)) {
    throw new InvitationUnavailable();
  }

  return { ...row, invitation: row.invitation };
}

async function forRecipient(tx: InvitationTransaction, user: Recipient, id: string) {
  if (!user.emailVerified) throw new InvitationForbidden();
  const { invitation, organizationName, organizationSlug } = await pending(tx, id);

  if (
    user.email.toLowerCase() !== invitation.email ||
    invitation.expiresAt.getTime() <= Date.now()
  ) {
    throw new InvitationUnavailable();
  }

  const { organizationId, role, email, expiresAt } = invitation;

  return {
    organizationId,
    organizationName,
    organizationSlug,
    role,
    email,
    expiresAt: expiresAt.toISOString(),
  };
}

export function createInvitationService(
  repository: InvitationRepository,
  baseURL: string,
  invitationLifetimeSeconds: number,
) {
  function present(row: Row & { role: CreateInvitation['role'] }): Invitation {
    const { id, email, role, organizationId, expiresAt } = row;
    const link = new URL('/invitations', baseURL);
    link.hash = id;

    return { id, email, role, organizationId, expiresAt: expiresAt.toISOString(), link: link.href };
  }

  async function issue(
    tx: InvitationTransaction,
    actorId: string,
    organizationId: string,
    input: CreateInvitation,
    action: 'invitation.created' | 'invitation.resent',
  ) {
    const { email, role } = input;

    if (await tx.hasPending(organizationId, email))
      throw new InvitationConflict('Invitation already pending');

    if (await tx.isMember(organizationId, email)) throw new InvitationConflict('Already a member');

    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + invitationLifetimeSeconds * 1000);
    const row = {
      id: randomUUID(),
      organizationId,
      email,
      role,
      createdAt,
      expiresAt,
      inviterId: actorId,
      status: 'pending',
    };

    await tx.insert(row);
    await tx.record({ organizationId, actorUserId: actorId, action, invitationId: row.id, role });

    return present(row);
  }

  async function cancel(
    tx: InvitationTransaction,
    actorId: string,
    organizationId: string,
    id: string,
  ) {
    const actorRole = await manager(tx, organizationId, actorId, true);
    const { invitation } = await pending(tx, id, organizationId);

    if (!canManageInvitation(actorRole, invitation.role, 'cancel')) throw new InvitationForbidden();

    await tx.close(id, 'canceled');
    await tx.record({
      organizationId,
      actorUserId: actorId,
      action: 'invitation.revoked',
      invitationId: id,
      role: invitation.role,
    });

    return invitation;
  }

  return {
    list(actorId: string, organizationId: string) {
      return repository.transaction(async (tx) => {
        const actorRole = await manager(tx, organizationId, actorId, false);
        const rows = await tx.list(organizationId);

        return {
          invitations: rows
            .filter(validRole)
            .filter((row) => canManageInvitation(actorRole, row.role, 'create'))
            .map(present),
        };
      });
    },

    create(actorId: string, organizationId: string, input: CreateInvitation) {
      return repository.transaction(async (tx) => {
        const actorRole = await manager(tx, organizationId, actorId, true);

        if (!canManageInvitation(actorRole, input.role, 'create')) throw new InvitationForbidden();

        return issue(tx, actorId, organizationId, input, 'invitation.created');
      });
    },

    revoke(actorId: string, organizationId: string, id: string) {
      return repository.transaction(async (tx) => {
        await cancel(tx, actorId, organizationId, id);
        return { status: 'revoked' } as const;
      });
    },

    resend(actorId: string, organizationId: string, id: string) {
      return repository.transaction(async (tx) => {
        const previous = await cancel(tx, actorId, organizationId, id);
        return issue(tx, actorId, organizationId, previous, 'invitation.resent');
      });
    },

    preview(user: Recipient, id: string) {
      return repository.transaction((tx) => forRecipient(tx, user, id));
    },

    decline(user: Recipient, id: string) {
      return repository.transaction(async (tx) => {
        const { organizationId, role } = await forRecipient(tx, user, id);
        await tx.close(id, 'rejected');
        await tx.record({
          organizationId,
          actorUserId: user.id,
          action: 'invitation.declined',
          invitationId: id,
          role,
        });
        return { status: 'declined' } as const;
      });
    },

    accept(user: Recipient, id: string) {
      return repository.transaction(async (tx) => {
        const preview = await forRecipient(tx, user, id);
        const { organizationId, role } = preview;
        const memberId = randomUUID();
        const added = await tx.addMember({
          id: memberId,
          organizationId,
          userId: user.id,
          role,
          createdAt: new Date(),
        });

        if (!added) throw new InvitationConflict('Already a member');

        await tx.close(id, 'accepted');
        const context = { organizationId, actorUserId: user.id, role };
        await tx.record({ ...context, action: 'invitation.accepted', invitationId: id });
        await tx.record({ ...context, action: 'member.added', memberId, userId: user.id });

        return { ...preview, memberId };
      });
    },
  };
}
