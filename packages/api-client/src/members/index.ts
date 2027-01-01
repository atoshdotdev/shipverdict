import {
  changeMembership,
  listMembers,
  type MemberQuery,
  type MembershipChange,
} from '@shipverdict/contracts';
import type { KyInstance } from 'ky';
import type { RequestOptions } from '../types.ts';

function scoped(path: string, organizationId: string) {
  const params = listMembers.params.parse({ organizationId });

  return path.replace(':organizationId', params.organizationId);
}

export function createMembersApi(http: KyInstance) {
  return {
    list(organizationId: string, query: Partial<MemberQuery> = {}, options: RequestOptions = {}) {
      return http(scoped(listMembers.path, organizationId), {
        ...options,
        method: listMembers.method,
        searchParams: listMembers.query.parse(query),
      }).json(listMembers.response[200]);
    },

    change(organizationId: string, change: MembershipChange, options: RequestOptions = {}) {
      return http(scoped(changeMembership.path, organizationId), {
        ...options,
        method: changeMembership.method,
        json: changeMembership.body.parse(change),
      }).json(changeMembership.response[200]);
    },
  };
}
