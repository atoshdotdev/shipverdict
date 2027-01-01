import { z } from 'zod/v4';

const reserved = new Set([
  'admin',
  'api',
  'auth',
  'docs',
  'login',
  'logout',
  'settings',
  'organizations',
  'onboarding',
  'invitations',
]);

const slug = z
  .string()
  .min(1)
  .max(63)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .refine((value) => !reserved.has(value), 'Reserved organization slug');

const fields = z.strictObject({ name: z.string().trim().min(1).max(100), slug });

const id = z.string().regex(/^[a-zA-Z0-9_-]+$/);

const permission = z.enum([
  'organization:read',
  'organization:update',
  'member:read',
  'invitation:create',
  'auditLog:read',
]);

const organization = fields.extend({
  id,
  role: z.enum(['member', 'admin', 'owner']),
  permissions: z.array(permission),
});

const path = '/organizations';
const error = z.object({ message: z.string() });
const readErrors = { 401: error, 404: error };
const writeErrors = { 400: error, 401: error, 403: error };

export const listOrganizations = {
  method: 'GET',
  path,
  response: {
    200: z.object({
      organizations: z.array(organization),
      activeOrganizationId: id.nullable(),
      canCreate: z.boolean(),
    }),
    401: error,
  },
} as const;

export const getOrganization = {
  method: 'GET',
  path: `${path}/by-slug/:slug`,
  params: z.object({ slug }),
  response: { 200: organization, 400: error, ...readErrors },
} as const;

export const createOrganization = {
  method: 'POST',
  path,
  body: fields,
  response: { 201: organization, ...writeErrors, 409: error },
} as const;

export const updateOrganization = {
  method: 'PATCH',
  path: `${path}/:id`,
  params: z.object({ id }),
  body: fields
    .partial()
    .refine(
      (value) => value.name !== undefined || value.slug !== undefined,
      'Provide a name or slug',
    ),
  response: { 200: organization, ...writeErrors, 404: error, 409: error },
} as const;

export const activateOrganization = {
  method: 'PUT',
  path: `${path}/active`,
  body: z.strictObject({ organizationId: id }),
  response: { 200: organization, ...writeErrors, 404: error },
} as const;

export type Organization = z.infer<typeof organization>;
export type OrganizationPermission = z.infer<typeof permission>;
export type CreateOrganization = z.infer<typeof fields>;
export type UpdateOrganization = z.infer<typeof updateOrganization.body>;
