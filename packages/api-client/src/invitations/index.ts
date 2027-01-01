import {
  acceptInvitation,
  createInvitation,
  declineInvitation,
  listInvitations,
  previewInvitation,
  resendInvitation,
  revokeInvitation,
  type CreateInvitation,
} from '@shipverdict/contracts';
import type { KyInstance } from 'ky';
import type { RequestOptions } from '../types.ts';

function scoped(path: string, organizationId: string) {
  const params = listInvitations.params.parse({ organizationId });

  return path.replace(':organizationId', params.organizationId);
}

export function createInvitationsApi(http: KyInstance) {
  return {
    list(organizationId: string, options: RequestOptions = {}) {
      return http(scoped(listInvitations.path, organizationId), {
        ...options,
        method: listInvitations.method,
      }).json(listInvitations.response[200]);
    },

    create(organizationId: string, input: CreateInvitation, options: RequestOptions = {}) {
      return http(scoped(createInvitation.path, organizationId), {
        ...options,
        method: createInvitation.method,
        json: createInvitation.body.parse(input),
      }).json(createInvitation.response[201]);
    },

    resend(organizationId: string, invitationId: string, options: RequestOptions = {}) {
      return http(scoped(resendInvitation.path, organizationId), {
        ...options,
        method: resendInvitation.method,
        json: resendInvitation.body.parse({ invitationId }),
      }).json(resendInvitation.response[200]);
    },

    revoke(organizationId: string, invitationId: string, options: RequestOptions = {}) {
      return http(scoped(revokeInvitation.path, organizationId), {
        ...options,
        method: revokeInvitation.method,
        json: revokeInvitation.body.parse({ invitationId }),
      }).json(revokeInvitation.response[200]);
    },

    preview(invitationId: string, options: RequestOptions = {}) {
      return http(previewInvitation.path, {
        ...options,
        method: previewInvitation.method,
        json: previewInvitation.body.parse({ invitationId }),
      }).json(previewInvitation.response[200]);
    },

    accept(invitationId: string, options: RequestOptions = {}) {
      return http(acceptInvitation.path, {
        ...options,
        method: acceptInvitation.method,
        json: acceptInvitation.body.parse({ invitationId }),
      }).json(acceptInvitation.response[200]);
    },

    decline(invitationId: string, options: RequestOptions = {}) {
      return http(declineInvitation.path, {
        ...options,
        method: declineInvitation.method,
        json: declineInvitation.body.parse({ invitationId }),
      }).json(declineInvitation.response[200]);
    },
  };
}
