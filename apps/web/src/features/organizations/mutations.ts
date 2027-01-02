import type { CreateOrganization, Organization } from '@shipverdict/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isHTTPError } from 'ky';
import { sessionQueryOptions } from '@/features/auth/queries';
import { apiClient } from '@/lib/api-client';
import { organizationsKey } from './queries';
import { organizationChanges } from './settings';

export function isSlugConflict(error: unknown) {
  return isHTTPError(error) && error.response.status === 409;
}

function useOrganizationMutation<T>(mutationFn: (input: T) => Promise<Organization>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    networkMode: 'always',
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: organizationsKey, refetchType: 'none' });
    },
    onError: (error) => {
      if (!isHTTPError(error)) return;

      if (error.response.status === 401)
        queryClient.setQueryData(sessionQueryOptions.queryKey, null);

      if (error.response.status === 403 || error.response.status === 404)
        void queryClient.invalidateQueries({ queryKey: organizationsKey });
    },
  });
}

export function useSaveOrganization(original?: Organization) {
  return useOrganizationMutation((values: CreateOrganization) =>
    original
      ? apiClient.organizations.update(original.id, organizationChanges(original, values))
      : apiClient.organizations.create(values),
  );
}

export function useActivateOrganization() {
  return useOrganizationMutation((id: string) => apiClient.organizations.activate(id));
}
