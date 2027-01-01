import {
  activateOrganization,
  createOrganization,
  getOrganization,
  listOrganizations,
  updateOrganization,
  type CreateOrganization,
  type UpdateOrganization,
} from '@shipverdict/contracts';
import type { KyInstance } from 'ky';
import type { RequestOptions } from '../types.ts';

export function createOrganizationsApi(http: KyInstance) {
  return {
    list(options: RequestOptions = {}) {
      return http(listOrganizations.path, { method: listOrganizations.method, ...options }).json(
        listOrganizations.response[200],
      );
    },

    getBySlug(slug: string, options: RequestOptions = {}) {
      const params = getOrganization.params.parse({ slug });

      return http(getOrganization.path.replace(':slug', params.slug), {
        method: getOrganization.method,
        ...options,
      }).json(getOrganization.response[200]);
    },

    create(input: CreateOrganization, options: RequestOptions = {}) {
      return http(createOrganization.path, {
        method: createOrganization.method,
        json: createOrganization.body.parse(input),
        ...options,
      }).json(createOrganization.response[201]);
    },

    update(id: string, input: UpdateOrganization, options: RequestOptions = {}) {
      const params = updateOrganization.params.parse({ id });

      return http(updateOrganization.path.replace(':id', params.id), {
        method: updateOrganization.method,
        json: updateOrganization.body.parse(input),
        ...options,
      }).json(updateOrganization.response[200]);
    },

    activate(organizationId: string, options: RequestOptions = {}) {
      return http(activateOrganization.path, {
        method: activateOrganization.method,
        json: activateOrganization.body.parse({ organizationId }),
        ...options,
      }).json(activateOrganization.response[200]);
    },
  };
}
