import { and, desc, eq, isNull, lt, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database, Transaction } from '../../database/index.ts';
import { members, users } from '../auth/schema.ts';
import { auditEvents } from './schema.ts';

const subject = alias(users, 'subject');

function operations(tx: Transaction, organizationId: string) {
  const scope = eq(auditEvents.organizationId, organizationId);

  return {
    async activeRole(userId: string) {
      const rows = await tx
        .select({ role: members.role })
        .from(members)
        .where(
          and(
            eq(members.organizationId, organizationId),
            eq(members.userId, userId),
            isNull(members.suspendedAt),
          ),
        );

      return rows.at(0)?.role;
    },

    async list(cursor: string | undefined, limit: number) {
      let before;

      if (cursor) {
        const [anchor] = await tx
          .select({ time: auditEvents.createdAt })
          .from(auditEvents)
          .where(and(scope, eq(auditEvents.id, cursor)));

        if (!anchor) return null;
        before = or(
          lt(auditEvents.createdAt, anchor.time),
          and(eq(auditEvents.createdAt, anchor.time), lt(auditEvents.id, cursor)),
        );
      }

      return tx
        .select({
          id: auditEvents.id,
          createdAt: auditEvents.createdAt,
          actorUserId: auditEvents.actorUserId,
          actorName: users.name,
          userName: subject.name,
          action: auditEvents.action,
          details: auditEvents.details,
        })
        .from(auditEvents)
        .innerJoin(users, eq(users.id, auditEvents.actorUserId))
        .leftJoin(subject, eq(subject.id, sql`${auditEvents.details}->>'userId'`))
        .where(and(scope, before))
        .orderBy(desc(auditEvents.createdAt), desc(auditEvents.id))
        .limit(limit);
    },
  };
}

export type AuditReader = ReturnType<typeof operations>;
export type AuditRepository = ReturnType<typeof createAuditRepository>;

export function createAuditRepository(db: Database) {
  return {
    read<T>(organizationId: string, work: (reader: AuditReader) => Promise<T>) {
      return db.transaction((tx) => work(operations(tx, organizationId)), {
        isolationLevel: 'repeatable read',
        accessMode: 'read only',
      });
    },
  };
}
