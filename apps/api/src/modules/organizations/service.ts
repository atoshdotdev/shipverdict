import { randomUUID } from 'node:crypto';
import type { CreateOrganization, Organization, UpdateOrganization } from '@shipverdict/contracts';
import { isOrganizationRole, organizationPermissions } from '../auth/organization-access.ts';
import type { OrganizationRepository, OrganizationTransaction } from './repository.ts';

export interface OrganizationSession {
  id: string;
  userId: string;
  activeOrganizationId?: string | null;
}

export class SessionExpired extends Error {}

function visibleOrganization(
  row: { id: string; name: string; slug: string; role: string } | undefined,
): Organization | undefined {
  if (!row || !isOrganizationRole(row.role)) return;

  const permissions = organizationPermissions(row.role);

  if (permissions.includes('organization:read')) return { ...row, role: row.role, permissions };
}

async function setActive(tx: OrganizationTransaction, session: OrganizationSession, id: string) {
  if (!(await tx.setActive(session.id, session.userId, id))) throw new SessionExpired();
}

export function createOrganizationService(repository: OrganizationRepository, canCreate: boolean) {
  return {
    async listForUser(session: OrganizationSession) {
      const rows = await repository.listForUser(session.userId);
      const organizations = rows.map(visibleOrganization).filter((org) => org !== undefined);
      const active = organizations.find((org) => org.id === session.activeOrganizationId);

      return { organizations, activeOrganizationId: active?.id ?? null, canCreate };
    },

    async findBySlug(userId: string, slug: string) {
      return visibleOrganization(await repository.findBySlug(userId, slug));
    },

    activate(session: OrganizationSession, id: string) {
      return repository.transaction(async (tx) => {
        const org = visibleOrganization(await tx.lockMembership(session.userId, id, 'share'));

        if (org) await setActive(tx, session, id);

        return org;
      });
    },

    async create(session: OrganizationSession, input: CreateOrganization) {
      if (!canCreate) return 'forbidden' as const;

      return repository.transaction(async (tx) => {
        const org = { id: randomUUID(), name: input.name, slug: input.slug };
        const createdAt = new Date();
        await tx.insertOrganization({ ...org, createdAt });
        const memberId = randomUUID();
        await tx.insertMember({
          id: memberId,
          organizationId: org.id,
          userId: session.userId,
          role: 'owner',
          createdAt,
        });
        await setActive(tx, session, org.id);
        const context = { organizationId: org.id, actorUserId: session.userId };
        await tx.recordAuditEvent({ ...context, action: 'organization.created' });
        await tx.recordAuditEvent({
          ...context,
          action: 'member.added',
          memberId,
          userId: session.userId,
          role: 'owner',
        });

        return {
          ...org,
          role: 'owner',
          permissions: organizationPermissions('owner'),
        } satisfies Organization;
      });
    },

    update(userId: string, id: string, input: UpdateOrganization) {
      return repository.transaction(async (tx) => {
        const org = visibleOrganization(await tx.lockMembership(userId, id, 'update'));

        if (!org) return;

        if (!org.permissions.includes('organization:update')) return 'forbidden';

        const changedFields = (['name', 'slug'] as const).filter(
          (key) => input[key] !== undefined && input[key] !== org[key],
        );

        if (!changedFields.length) return org;

        const changes = { name: input.name ?? org.name, slug: input.slug ?? org.slug };
        await tx.updateOrganization(id, changes);
        await tx.recordAuditEvent({
          organizationId: id,
          actorUserId: userId,
          action: 'organization.updated',
          changedFields,
        });

        return { ...org, ...changes };
      });
    },
  };
}
