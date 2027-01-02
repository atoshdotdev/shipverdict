import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { isHTTPError } from 'ky';
import { useCallback, useEffect, useId } from 'react';
import { sessionQueryOptions } from '@/features/auth/queries';
import { organizationsKey } from '@/features/organizations/queries';
import { apiClient } from '@/lib/api-client';

export const directoryKey = (organizationId: string) => ['directory', organizationId] as const;

const options = { gcTime: 0, retry: false, networkMode: 'always' } as const;

export function useDirectoryError() {
  const client = useQueryClient();
  return useCallback(
    (error: unknown) => {
      if (!isHTTPError(error)) return;
      if (error.response.status === 401) client.setQueryData(sessionQueryOptions.queryKey, null);
      if ([403, 404].includes(error.response.status))
        void client.invalidateQueries({ queryKey: organizationsKey });
    },
    [client],
  );
}

function useRefreshAccess(error: Error | null) {
  const handleError = useDirectoryError();
  useEffect(() => {
    if (error) handleError(error);
  }, [error, handleError]);
}

export function useMembers(organizationId: string, userId: string) {
  const query = useInfiniteQuery({
    ...options,
    queryKey: [...directoryKey(organizationId), userId, 'members'],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      apiClient.members.list(organizationId, { cursor: pageParam }, { signal }),
    getNextPageParam: (page) => page.nextCursor,
  });
  useRefreshAccess(query.error);
  return query;
}

export function useInvitations(organizationId: string, userId: string) {
  const query = useQuery({
    ...options,
    queryKey: [...directoryKey(organizationId), userId, 'invitations'],
    queryFn: ({ signal }) => apiClient.invitations.list(organizationId, { signal }),
  });
  useRefreshAccess(query.error);
  return query;
}

export function useInvitationPreview(invitationId: string) {
  // The recipient screen remounts for each link and account. Keep the secret out of query keys.
  const instance = useId();
  // oxlint-disable-next-line @tanstack/query/exhaustive-deps -- The keyed screen gives each invitation a private cache entry.
  const query = useQuery({
    ...options,
    queryKey: ['invitation-preview', instance],
    queryFn: ({ signal }) => apiClient.invitations.preview(invitationId, { signal }),
  });
  useRefreshAccess(query.error);
  return query;
}
