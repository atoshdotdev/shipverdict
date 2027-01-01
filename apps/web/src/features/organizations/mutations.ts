import type { CreateOrganization } from '@shipverdict/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isHTTPError } from 'ky';
import { sessionQueryOptions } from '@/features/auth/queries';
import { apiClient } from '@/lib/api-client';
import { organizationsKey } from './queries';

export function isSlugConflict(error: unknown) {
  return isHTTPError(error) && error.response.status === 409;
}

export function useCreateOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateOrganization) => apiClient.organizations.create(input),
    networkMode: 'always',
    onError: (error) => {
      if (!isHTTPError(error)) return;

      if (error.response.status === 401)
        queryClient.setQueryData(sessionQueryOptions.queryKey, null);

      if (error.response.status === 403)
        void queryClient.invalidateQueries({ queryKey: organizationsKey });
    },
  });
}
