import { drizzleAdapter } from '@better-auth/drizzle-adapter/relations-v2';
import { betterAuth, type BetterAuthOptions } from 'better-auth/minimal';
import { organization } from 'better-auth/plugins/organization';
import fp from 'fastify-plugin';
import type { Database } from '../../database/index.ts';
import { organizationAccess, organizationRoles } from './organization-access.ts';
import { getSocialProviders } from './providers.ts';
import * as schema from './schema.ts';

interface CreateAuthOptions {
  baseURL: string;
  secret: string;
  invitationLifetimeSeconds: number;
  socialProviders?: BetterAuthOptions['socialProviders'];
}

export function createAuth(
  db: Database,
  { invitationLifetimeSeconds, ...options }: CreateAuthOptions,
) {
  const organizations = organization({
    ac: organizationAccess,
    roles: organizationRoles,
    disableOrganizationDeletion: true,
    invitationExpiresIn: invitationLifetimeSeconds,
    requireEmailVerificationOnInvitation: true,
  });

  return betterAuth({
    ...options,
    plugins: [organizations],
    disabledPaths: Object.values(organizations.endpoints).map((endpoint) => endpoint.path),
    database: drizzleAdapter(db, { provider: 'pg', schema, usePlural: true, transaction: true }),
    advanced: { database: { joins: true } },
  });
}

export type Auth = ReturnType<typeof createAuth>;
export type AuthSession = Auth['$Infer']['Session'];

declare module 'fastify' {
  interface FastifyInstance {
    auth: Auth;
  }
}

export const authPlugin = fp(
  async (app) => {
    const auth = createAuth(app.db, {
      baseURL: app.config.BETTER_AUTH_URL,
      secret: app.config.BETTER_AUTH_SECRET,
      invitationLifetimeSeconds: app.config.ORGANIZATION_INVITATION_EXPIRES_IN_SECONDS,
      socialProviders: getSocialProviders(app.config),
    });
    await auth.$context;
    app.decorate('auth', auth);
  },
  { name: 'auth', dependencies: ['database'] },
);
