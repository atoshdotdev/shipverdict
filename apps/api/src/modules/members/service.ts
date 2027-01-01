import type { Member, MemberAction, MemberQuery, MembershipChange } from '@shipverdict/contracts';
import {
  canManageMember,
  isOrganizationRole,
  organizationPermissions,
} from '../auth/organization-access.ts';
import type { MemberRepository, MemberTransaction } from './repository.ts';

type Row = NonNullable<Awaited<ReturnType<MemberTransaction['target']>>>;
type Actor = { userId: string; createdAt: Date };

export class MembershipUnavailable extends Error {}
export class MembershipForbidden extends Error {}
export class MembershipConflict extends Error {}

function requireMember(row: Row | undefined) {
  if (!row || !isOrganizationRole(row.role)) throw new MembershipUnavailable();

  return { ...row, role: row.role };
}

async function activeActor(tx: MemberTransaction, userId: string) {
  const actor = requireMember(await tx.actor(userId));

  if (actor.suspendedAt) throw new MembershipUnavailable();

  return actor;
}

function lastOwner(target: Row, owners: number) {
  return target.role === 'owner' && !target.suspendedAt && owners <= 1;
}

function allowedActions(actor: Row, target: Row, owners: number): MemberAction[] {
  if (lastOwner(target, owners)) return [];

  if (actor.id === target.id) return ['member:leave'];

  const actions: MemberAction[] = [];
  const status = target.suspendedAt ? 'member:reactivate' : 'member:suspend';

  if (canManageMember(actor.role, target.role, status)) actions.push(status);

  if (canManageMember(actor.role, target.role, 'member:delete')) actions.push('member:delete');

  if (!target.suspendedAt && canManageMember(actor.role, target.role, 'member:update'))
    actions.push('member:update');

  return actions;
}

export function createMemberService(repository: MemberRepository) {
  return {
    list(organizationId: string, userId: string, { limit, cursor }: MemberQuery) {
      return repository.transaction(organizationId, false, async (tx) => {
        const actor = await activeActor(tx, userId);

        if (!organizationPermissions(actor.role).includes('member:read'))
          throw new MembershipForbidden();

        const owners = await tx.activeOwners();
        const rows = await tx.list(cursor, limit + 1);
        const members = rows.slice(0, limit).map((row): Member => ({
          id: row.id,
          userId: row.userId,
          name: row.name,
          role: requireMember(row).role,
          suspended: !!row.suspendedAt,
          isSelf: row.id === actor.id,
          allowedActions: allowedActions(actor, row, owners),
        }));

        return { members, nextCursor: rows.length > limit ? members[limit - 1].id : null };
      });
    },

    change(organizationId: string, session: Actor, change: MembershipChange) {
      return repository.transaction(organizationId, true, async (tx) => {
        const actor = await activeActor(tx, session.userId);
        const target =
          change.action === 'member:leave'
            ? actor
            : requireMember(await tx.target(change.memberId));
        const owners = await tx.activeOwners();

        if (lastOwner(target, owners)) {
          if (actor.id !== target.id) throw new MembershipForbidden();

          throw new MembershipConflict('An active owner must remain');
        }

        if (!allowedActions(actor, target, owners).includes(change.action))
          throw new MembershipForbidden();

        const changesOwnership =
          target.role === 'owner' || (change.action === 'member:update' && change.role === 'owner');

        if (changesOwnership && !(session.createdAt.getTime() > Date.now() - 5 * 60 * 1000)) {
          throw new MembershipForbidden('Sign in again before changing ownership');
        }

        const context = {
          organizationId,
          actorUserId: actor.userId,
          memberId: target.id,
          userId: target.userId,
        };

        switch (change.action) {
          case 'member:update':
            if (!canManageMember(actor.role, change.role, change.action))
              throw new MembershipForbidden();

            if (change.role === target.role) throw new MembershipConflict('Role is unchanged');

            await tx.update(target.id, { role: change.role });
            await tx.record({
              ...context,
              action: 'member.role_changed',
              previousRole: target.role,
              newRole: change.role,
            });
            break;

          case 'member:suspend':
          case 'member:reactivate': {
            const suspend = change.action === 'member:suspend';
            await tx.update(target.id, { suspendedAt: suspend ? new Date() : null });
            if (suspend) await tx.clearSelection(target.userId);
            await tx.record({
              ...context,
              action: suspend ? 'member.suspended' : 'member.reactivated',
              role: target.role,
            });
            break;
          }

          case 'member:leave':
          case 'member:delete':
            await tx.remove(target.id);
            await tx.clearSelection(target.userId);
            await tx.record({
              ...context,
              action: change.action === 'member:leave' ? 'member.left' : 'member.removed',
              role: target.role,
            });
            break;
        }

        return { memberId: target.id, action: change.action };
      });
    },
  };
}
