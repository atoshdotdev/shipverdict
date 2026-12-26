import { createApiClient } from '@shipverdict/api-client';
import ky from 'ky';

const http = ky.create({
  prefix: import.meta.env.VITE_API_URL || '/api',
  retry: 0,
});

export const apiClient = createApiClient(http);
