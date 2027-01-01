import { and, count, eq, gt, isNull } from 'drizzle-orm';
import type { Database, Transaction } from '../../database/index.ts';
import type { AuditEvent } from '../audit/events.ts';
import { recordAuditEvent } from '../audit/record.ts';
import { members, organizations, sessions, users } from '../auth/schema.ts';

function operations(tx: Transaction, organizationId: string) {
  const scope = eq(members.organizationId, organizationId);
  const byId = (id: string) => and(scope, eq(members.id, id));
  const fields = {
    id: members.id,
    userId: members.userId,
    role: members.role,
    suspendedAt: members.suspendedAt,
  };

  return {
    async actor(userId: string) {
      const rows = await tx
        .select(fields)
        .from(members)
        .where(and(scope, eq(members.userId, userId)));

      return rows.at(0);
    },

    async target(id: string) {
      const rows = await tx.select(fields).from(members).where(byId(id));

      return rows.at(0);
    },

    async activeOwners() {
      const [row] = await tx
        .select({ total: count() })
        .from(members)
        .where(and(scope, eq(members.role, 'owner'), isNull(members.suspendedAt)));

      return row.total;
    },

    async list(cursor: string | undefined, limit: number) {
      return await tx
        .select({ ...fields, name: users.name })
        .from(members)
        .innerJoin(users, eq(members.userId, users.id))
        .where(and(scope, cursor ? gt(members.id, cursor) : undefined))
        .orderBy(members.id)
        .limit(limit);
    },

    async update(id: string, changes: { role: string } | { suspendedAt: Date | null }) {
      await tx.update(members).set(changes).where(byId(id));
    },

    async remove(id: string) {
      await tx.delete(members).where(byId(id));
    },

    async clearSelection(userId: string) {
      await tx
        .update(sessions)
        .set({ activeOrganizationId: null })
        .where(and(eq(sessions.userId, userId), eq(sessions.activeOrganizationId, organizationId)));
    },

    record(event: AuditEvent) {
      return recordAuditEvent(tx, event);
    },
  };
}

export type MemberTransaction = ReturnType<typeof operations>;
export type MemberRepository = ReturnType<typeof createMemberRepository>;

export function createMemberRepository(db: Database) {
  return {
    transaction<T>(
      organizationId: string,
      write: boolean,
      work: (tx: MemberTransaction) => Promise<T>,
    ) {
      return db.transaction(async (tx) => {
        await tx
          .select({ id: organizations.id })
          .from(organizations)
          .where(eq(organizations.id, organizationId))
          .for(write ? 'no key update' : 'share');
        return work(operations(tx, organizationId));
      });
    },
  };
}
