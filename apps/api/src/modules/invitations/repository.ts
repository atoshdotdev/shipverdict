import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import type { Database, Transaction } from '../../database/index.ts';
import type { AuditEvent } from '../audit/events.ts';
import { recordAuditEvent } from '../audit/record.ts';
import { invitations, members, organizations, users } from '../auth/schema.ts';

function operations(tx: Transaction) {
  return {
    async managerRole(organizationId: string, userId: string, write: boolean) {
      const [actor] = await tx
        .select({ role: members.role })
        .from(organizations)
        .innerJoin(members, eq(members.organizationId, organizations.id))
        .where(
          and(
            eq(organizations.id, organizationId),
            eq(members.userId, userId),
            isNull(members.suspendedAt),
          ),
        )
        .for(write ? 'no key update' : 'share');

      return actor?.role;
    },

    async list(organizationId: string) {
      return await tx
        .select()
        .from(invitations)
        .where(
          and(eq(invitations.organizationId, organizationId), eq(invitations.status, 'pending')),
        )
        .orderBy(desc(invitations.createdAt), invitations.id);
    },

    async isMember(organizationId: string, email: string) {
      const [member] = await tx
        .select({ id: members.id })
        .from(members)
        .innerJoin(users, eq(users.id, members.userId))
        .where(
          and(eq(members.organizationId, organizationId), sql`lower(${users.email}) = ${email}`),
        )
        .limit(1);

      return !!member;
    },

    async hasPending(organizationId: string, email: string) {
      const [pending] = await tx
        .select({ id: invitations.id })
        .from(invitations)
        .where(
          and(
            eq(invitations.organizationId, organizationId),
            eq(invitations.email, email),
            eq(invitations.status, 'pending'),
          ),
        )
        .limit(1);

      return !!pending;
    },

    async lockInvitation(id: string, organizationId?: string) {
      const rows = await tx
        .select({
          invitation: invitations,
          organizationName: organizations.name,
          organizationSlug: organizations.slug,
        })
        .from(invitations)
        .innerJoin(organizations, eq(organizations.id, invitations.organizationId))
        .where(
          and(
            eq(invitations.id, id),
            organizationId === undefined
              ? undefined
              : eq(invitations.organizationId, organizationId),
          ),
        )
        .for('update', { of: invitations });

      return rows.at(0);
    },

    async insert(row: typeof invitations.$inferInsert) {
      await tx.insert(invitations).values(row);
    },

    async close(id: string, status: 'canceled' | 'accepted' | 'rejected') {
      await tx.update(invitations).set({ status }).where(eq(invitations.id, id));
    },

    async addMember(row: typeof members.$inferInsert) {
      const [added] = await tx
        .insert(members)
        .values(row)
        .onConflictDoNothing({ target: [members.organizationId, members.userId] })
        .returning({ id: members.id });

      return !!added;
    },

    record(event: AuditEvent) {
      return recordAuditEvent(tx, event);
    },
  };
}

export type InvitationTransaction = ReturnType<typeof operations>;
export type InvitationRepository = ReturnType<typeof createInvitationRepository>;

export function createInvitationRepository(db: Database) {
  return {
    transaction<T>(work: (tx: InvitationTransaction) => Promise<T>) {
      return db.transaction((tx) => work(operations(tx)));
    },
  };
}
