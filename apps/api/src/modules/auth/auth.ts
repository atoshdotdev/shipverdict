import { drizzleAdapter } from '@better-auth/drizzle-adapter/relations-v2';
import { betterAuth, type BetterAuthOptions } from 'better-auth/minimal';
import { organization } from 'better-auth/plugins/organization';
import type { Database } from '../../database/index.ts';
import { organizationAccess, organizationRoles } from './organization-access.ts';
import * as schema from './schema.ts';

interface CreateAuthOptions {
  baseURL: string;
  secret: string;
  socialProviders?: BetterAuthOptions['socialProviders'];
}

export function createAuth(db: Database, options: CreateAuthOptions) {
  const organizations = organization({
    ac: organizationAccess,
    roles: organizationRoles,
    disableOrganizationDeletion: true,
    invitationExpiresIn: 7 * 24 * 60 * 60,
    requireEmailVerificationOnInvitation: true,
  });

  return betterAuth({
    ...options,
    plugins: [organizations],
    // Keep organization operations server-only until authorization and auditing are in place.
    disabledPaths: Object.values(organizations.endpoints).map((endpoint) => endpoint.path),
    database: drizzleAdapter(db, { provider: 'pg', schema, usePlural: true, transaction: true }),
    advanced: { database: { joins: true } },
  });
}
