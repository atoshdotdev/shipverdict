import { queryOptions } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { fetchSession } from './api';

export const sessionQueryOptions = queryOptions({
  queryKey: ['auth', 'session'],
  queryFn: ({ signal }) => fetchSession(signal),
  staleTime: 5 * 60 * 1000,
  refetchOnWindowFocus: 'always',
  retry: false,
  networkMode: 'always',
});

export const authProvidersQueryOptions = queryOptions({
  queryKey: ['auth', 'providers'],
  queryFn: ({ signal }) => apiClient.auth.listProviders({ signal }),
  staleTime: 5 * 60 * 1000,
  retry: false,
  networkMode: 'always',
});
