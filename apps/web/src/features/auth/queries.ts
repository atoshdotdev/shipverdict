import { queryOptions } from '@tanstack/react-query';
import { fetchAuthProviders, fetchSession } from './api';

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
  queryFn: ({ signal }) => fetchAuthProviders(signal),
  staleTime: 5 * 60 * 1000,
  retry: false,
  networkMode: 'always',
});
