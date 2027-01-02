import { listAuditEvents, type AuditQuery } from '@shipverdict/contracts';
import type { KyInstance } from 'ky';
import type { RequestOptions } from '../types.ts';

export function createAuditApi(http: KyInstance) {
  return {
    list(organizationId: string, query: Partial<AuditQuery> = {}, options: RequestOptions = {}) {
      const params = listAuditEvents.params.parse({ organizationId });

      return http(listAuditEvents.path.replace(':organizationId', params.organizationId), {
        ...options,
        method: listAuditEvents.method,
        searchParams: listAuditEvents.query.parse(query),
      }).json(listAuditEvents.response[200]);
    },
  };
}
