import { z } from 'zod/v4';

const role = z.enum(['member', 'admin']);
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const organizationId = z.string().regex(/^[a-zA-Z0-9_-]+$/);
const params = z.object({ organizationId });
const path = '/organizations/:organizationId/invitations';
const reference = z.strictObject({ invitationId: z.uuid() });
const invitation = z.object({
  id: z.uuid(),
  organizationId,
  email,
  role,
  expiresAt: z.iso.datetime(),
  link: z.url(),
});
const preview = invitation.omit({ id: true, link: true }).extend({
  organizationName: z.string(),
  organizationSlug: z.string(),
});
const error = z.object({ message: z.string() });
const errors = { 400: error, 401: error, 403: error, 404: error, 409: error };

export const listInvitations = {
  method: 'GET',
  path,
  params,
  response: {
    200: z.object({ invitations: z.array(invitation) }),
    401: error,
    403: error,
    404: error,
    400: error,
  },
} as const;

export const createInvitation = {
  method: 'POST',
  path,
  params,
  body: z.strictObject({ email, role }),
  response: { 201: invitation, ...errors },
} as const;

export const resendInvitation = {
  method: 'POST',
  path: `${path}/resend`,
  params,
  body: reference,
  response: { 200: invitation, ...errors },
} as const;

export const revokeInvitation = {
  method: 'POST',
  path: `${path}/revoke`,
  params,
  body: reference,
  response: { 200: z.object({ status: z.literal('revoked') }), ...errors },
} as const;

export const previewInvitation = {
  method: 'POST',
  path: '/invitations/preview',
  body: reference,
  response: { 200: preview, ...errors },
} as const;

export const acceptInvitation = {
  method: 'POST',
  path: '/invitations/accept',
  body: reference,
  response: { 200: preview.extend({ memberId: z.string() }), ...errors },
} as const;

export const declineInvitation = {
  method: 'POST',
  path: '/invitations/decline',
  body: reference,
  response: { 200: z.object({ status: z.literal('declined') }), ...errors },
} as const;

export type CreateInvitation = z.infer<typeof createInvitation.body>;
export type Invitation = z.infer<typeof invitation>;
