import { auditEntry, type AuditQuery } from '@shipverdict/contracts';
import { isOrganizationRole, organizationPermissions } from '../auth/organization-access.ts';
import type { AuditRepository } from './repository.ts';

export function createAuditService(repository: AuditRepository) {
  return {
    list(organizationId: string, userId: string, { cursor, limit }: AuditQuery) {
      return repository.read(organizationId, async (reader) => {
        const role = await reader.activeRole(userId);

        if (!role || !isOrganizationRole(role)) return { error: 'unavailable' } as const;

        if (!organizationPermissions(role).includes('auditLog:read'))
          return { error: 'forbidden' } as const;

        const rows = await reader.list(cursor, limit + 1);

        if (!rows) return { error: 'cursor' } as const;

        const events = rows.slice(0, limit).map(({ details, createdAt, ...row }) =>
          auditEntry.parse({
            ...details,
            ...row,
            organizationId,
            createdAt: createdAt.toISOString(),
          }),
        );

        return { events, nextCursor: rows.length > limit ? events[limit - 1].id : null };
      });
    },
  };
}
