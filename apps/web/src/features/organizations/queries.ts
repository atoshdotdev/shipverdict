import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isHTTPError } from 'ky';
import { useEffect } from 'react';
import { sessionQueryOptions } from '@/features/auth/queries';
import { apiClient } from '@/lib/api-client';
import { organizationSlug } from './navigation';

export const organizationsKey = ['organizations'] as const;

function useOrganizationQuery<T>(queryKey: string[], load: (signal: AbortSignal) => Promise<T>) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => load(signal),
    retry: false,
    networkMode: 'always',
    gcTime: 0,
  });

  const expired = isHTTPError(query.error) && query.error.response.status === 401;

  useEffect(() => {
    if (expired) client.setQueryData(sessionQueryOptions.queryKey, null);
  }, [client, expired]);

  if (query.error && !expired) throw query.error;

  return query;
}

export function useOrganizations(userId: string) {
  return useOrganizationQuery([...organizationsKey, userId], (signal) =>
    apiClient.organizations.list({ signal }),
  );
}

export function useOrganization(userId: string, slug: string) {
  return useOrganizationQuery([...organizationsKey, userId, slug], async (signal) => {
    if (!organizationSlug(slug)) return null;

    try {
      return await apiClient.organizations.getBySlug(slug, { signal });
    } catch (error) {
      if (isHTTPError(error) && error.response.status === 404) return null;

      throw error;
    }
  });
}
