import { createHash } from 'node:crypto';
import { z } from 'zod';

const id = z.string().min(1);
const role = z.enum(['member', 'admin', 'owner']);
const context = { organizationId: id, actorUserId: id };
const member = { memberId: id, userId: id };

const event = z.discriminatedUnion('action', [
  z.strictObject({
    ...context,
    action: z.literal('organization.created'),
  }),
  z.strictObject({
    ...context,
    action: z.literal('organization.updated'),
    changedFields: z.array(z.enum(['name', 'slug'])).nonempty(),
  }),
  z.strictObject({
    ...context,
    action: z.enum([
      'invitation.created',
      'invitation.resent',
      'invitation.revoked',
      'invitation.accepted',
      'invitation.declined',
    ]),
    invitationId: id,
    role: role.exclude(['owner']),
  }),
  z.strictObject({
    ...context,
    action: z.enum([
      'member.added',
      'member.suspended',
      'member.reactivated',
      'member.removed',
      'member.left',
    ]),
    ...member,
    role,
  }),
  z.strictObject({
    ...context,
    action: z.literal('member.role_changed'),
    ...member,
    previousRole: role,
    newRole: role,
  }),
]);

export type AuditEvent = z.infer<typeof event>;

export function toAuditRow(input: AuditEvent) {
  const { organizationId, actorUserId, action, ...details } = event.parse(input);

  if ('invitationId' in details) {
    const invitationRef = createHash('sha256').update(details.invitationId).digest('hex');
    return { organizationId, actorUserId, action, details: { invitationRef, role: details.role } };
  }

  return { organizationId, actorUserId, action, details };
}
