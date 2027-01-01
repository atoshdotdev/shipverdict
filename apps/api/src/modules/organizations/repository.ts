import { and, eq, gt, isNull } from 'drizzle-orm';
import type { Database, Transaction } from '../../database/index.ts';
import type { AuditEvent } from '../audit/events.ts';
import { recordAuditEvent } from '../audit/record.ts';
import { members, organizations, sessions } from '../auth/schema.ts';

export class OrganizationSlugConflict extends Error {}

function memberships(db: Pick<Database, 'select'>, userId: string) {
  return db
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      role: members.role,
    })
    .from(organizations)
    .innerJoin(
      members,
      and(
        eq(members.organizationId, organizations.id),
        eq(members.userId, userId),
        isNull(members.suspendedAt),
      ),
    );
}

function transactionRepository(tx: Transaction) {
  return {
    async lockMembership(userId: string, organizationId: string, mode: 'share' | 'update') {
      const rows = await memberships(tx, userId)
        .where(eq(organizations.id, organizationId))
        .for(mode);
      return rows.at(0);
    },

    async insertOrganization(row: typeof organizations.$inferInsert) {
      await tx.insert(organizations).values(row);
    },

    async insertMember(row: typeof members.$inferInsert) {
      await tx.insert(members).values(row);
    },

    async updateOrganization(id: string, changes: { name: string; slug: string }) {
      await tx.update(organizations).set(changes).where(eq(organizations.id, id));
    },

    async setActive(sessionId: string, userId: string, organizationId: string) {
      const [updated] = await tx
        .update(sessions)
        .set({ activeOrganizationId: organizationId })
        .where(
          and(
            eq(sessions.id, sessionId),
            eq(sessions.userId, userId),
            gt(sessions.expiresAt, new Date()),
          ),
        )
        .returning({ id: sessions.id });
      return !!updated;
    },

    recordAuditEvent(event: AuditEvent) {
      return recordAuditEvent(tx, event);
    },
  };
}

export type OrganizationTransaction = ReturnType<typeof transactionRepository>;
export type OrganizationRepository = ReturnType<typeof createOrganizationRepository>;

export function createOrganizationRepository(db: Database) {
  return {
    async listForUser(userId: string) {
      return await memberships(db, userId).orderBy(organizations.name, organizations.id);
    },

    async findBySlug(userId: string, slug: string) {
      const rows = await memberships(db, userId).where(eq(organizations.slug, slug));
      return rows.at(0);
    },

    async transaction<T>(work: (tx: OrganizationTransaction) => Promise<T>) {
      try {
        return await db.transaction((tx) => work(transactionRepository(tx)));
      } catch (error) {
        if (
          error instanceof Error &&
          error.cause instanceof Error &&
          'constraint' in error.cause &&
          error.cause.constraint === 'organizations_slug_key'
        ) {
          throw new OrganizationSlugConflict();
        }

        throw error;
      }
    },
  };
}
