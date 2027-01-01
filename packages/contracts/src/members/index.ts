import { z } from 'zod/v4';

const id = z.string().regex(/^[a-zA-Z0-9_-]+$/);

const path = '/organizations/:organizationId/members';

const params = z.object({ organizationId: id });

const error = z.object({ message: z.string() });

const role = z.enum(['member', 'admin', 'owner']);

const management = z.enum(['member:delete', 'member:suspend', 'member:reactivate']);

const action = z.enum([...management.options, 'member:update', 'member:leave']);

const member = z.object({
  id,
  userId: id,
  name: z.string(),
  role,
  suspended: z.boolean(),
  isSelf: z.boolean(),
  allowedActions: z.array(action),
});

const query = z.object({
  cursor: id.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const change = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('member:leave') }),
  z.strictObject({ action: management, memberId: id }),
  z.strictObject({ action: z.literal('member:update'), memberId: id, role }),
]);

export const listMembers = {
  method: 'GET',
  path,
  params,
  query,
  response: {
    200: z.object({ members: z.array(member), nextCursor: id.nullable() }),
    400: error,
    401: error,
    403: error,
    404: error,
  },
} as const;

export const changeMembership = {
  method: 'POST',
  path: `${path}/actions`,
  params,
  body: change,
  response: {
    200: z.object({ memberId: id, action }),
    400: error,
    401: error,
    403: error,
    404: error,
    409: error,
  },
} as const;

export type Member = z.infer<typeof member>;
export type MemberAction = z.infer<typeof action>;
export type MembershipChange = z.infer<typeof change>;
export type MemberQuery = z.infer<typeof query>;
