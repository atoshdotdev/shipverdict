import type { KyInstance } from 'ky';
import { createAuthApi } from './auth/index.ts';
import { createInvitationsApi } from './invitations/index.ts';
import { createMembersApi } from './members/index.ts';
import { createOrganizationsApi } from './organizations/index.ts';

export type { RequestOptions } from './types.ts';

export function createApiClient(http: KyInstance) {
  return {
    auth: createAuthApi(http),
    invitations: createInvitationsApi(http),
    members: createMembersApi(http),
    organizations: createOrganizationsApi(http),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
