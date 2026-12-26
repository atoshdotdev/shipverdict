import type { KyInstance } from 'ky';
import { createAuthApi } from './auth/index.ts';

export type { RequestOptions } from './types.ts';

export function createApiClient(http: KyInstance) {
  return {
    auth: createAuthApi(http),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
