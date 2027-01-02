import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { isHTTPError } from 'ky';
import { useEffect } from 'react';
import { sessionQueryOptions } from '@/features/auth/queries';
import { organizationsKey } from '@/features/organizations/queries';
import { apiClient } from '@/lib/api-client';

export function useAuditHistory(organizationId: string, userId: string) {
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: ['audit', organizationId, userId],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      apiClient.audit.list(organizationId, { cursor: pageParam }, { signal }),
    getNextPageParam: (page) => page.nextCursor,
    retry: false,
    gcTime: 0,
    networkMode: 'always',
  });
  const status = isHTTPError(query.error) ? query.error.response.status : undefined;
  const denied = status === 403 || status === 404;
  useEffect(() => {
    if (status === 401) client.setQueryData(sessionQueryOptions.queryKey, null);
    if (denied) void client.invalidateQueries({ queryKey: organizationsKey });
  }, [client, status, denied]);
  return { query, denied };
}
