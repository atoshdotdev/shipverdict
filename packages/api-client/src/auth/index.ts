import { listAuthProviders, type AuthProvidersResponse } from '@shipverdict/contracts';
import type { KyInstance } from 'ky';
import type { RequestOptions } from '../types.ts';

export function createAuthApi(http: KyInstance) {
  return {
    listProviders({ signal }: RequestOptions = {}): Promise<AuthProvidersResponse> {
      return http(listAuthProviders.path, {
        method: listAuthProviders.method,
        ...(signal && { signal }),
      }).json(listAuthProviders.response[200]);
    },
  };
}
