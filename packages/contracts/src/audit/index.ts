import { z } from 'zod/v4';

const id = z.string().regex(/^[a-zA-Z0-9_-]+$/);
const role = z.enum(['member', 'admin', 'owner']);
const context = {
  id: z.uuid(),
  organizationId: id,
  createdAt: z.iso.datetime(),
  actorUserId: id,
  actorName: z.string(),
};
const member = { memberId: id, userId: id, userName: z.string().nullable() };

export const auditEntry = z.discriminatedUnion('action', [
  z.object({ ...context, action: z.literal('organization.created') }),
  z.object({
    ...context,
    action: z.literal('organization.updated'),
    changedFields: z.array(z.enum(['name', 'slug'])).nonempty(),
  }),
  z.object({
    ...context,
    action: z.enum([
      'invitation.created',
      'invitation.resent',
      'invitation.revoked',
      'invitation.accepted',
      'invitation.declined',
    ]),
    invitationRef: z.string().regex(/^[a-f0-9]{64}$/),
    role: role.exclude(['owner']),
  }),
  z.object({
    ...context,
    ...member,
    action: z.enum([
      'member.added',
      'member.suspended',
      'member.reactivated',
      'member.removed',
      'member.left',
    ]),
    role,
  }),
  z.object({
    ...context,
    ...member,
    action: z.literal('member.role_changed'),
    previousRole: role,
    newRole: role,
  }),
]);

const error = z.object({ message: z.string() });

export const listAuditEvents = {
  method: 'GET',
  path: '/organizations/:organizationId/audit-events',
  params: z.object({ organizationId: id }),
  query: z.object({
    cursor: z.uuid().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  }),
  response: {
    200: z.object({ events: z.array(auditEntry), nextCursor: z.uuid().nullable() }),
    400: error,
    401: error,
    403: error,
    404: error,
  },
} as const;

export type AuditEntry = z.infer<typeof auditEntry>;
export type AuditQuery = z.infer<typeof listAuditEvents.query>;
