import type { CreateInvitation, MembershipChange } from '@shipverdict/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { organizationsKey } from '@/features/organizations/queries';
import { directoryKey, useDirectoryError } from './queries';

type InvitationChange =
  | { action: 'create'; input: CreateInvitation }
  | { action: 'resend' | 'revoke'; id: string };

function useDirectoryMutation<T extends MembershipChange | InvitationChange>(
  organizationId: string,
  mutationFn: (input: T) => Promise<unknown>,
) {
  const client = useQueryClient();
  const handleError = useDirectoryError();

  return useMutation({
    mutationFn,
    networkMode: 'always',
    gcTime: 0,
    onError: handleError,
    onSettled: (_, error, input) => {
      if (!error && input.action === 'member:leave') {
        void client.invalidateQueries({ queryKey: organizationsKey, refetchType: 'none' });
        return;
      }

      return client.invalidateQueries({ queryKey: directoryKey(organizationId) });
    },
  });
}

export function useChangeMember(organizationId: string) {
  return useDirectoryMutation(organizationId, (change: MembershipChange) =>
    apiClient.members.change(organizationId, change),
  );
}

export function useChangeInvitation(organizationId: string) {
  return useDirectoryMutation(organizationId, (change: InvitationChange) => {
    if (change.action === 'create')
      return apiClient.invitations.create(organizationId, change.input);

    return apiClient.invitations[change.action](organizationId, change.id);
  });
}

export function useInvitationDecision(invitationId: string) {
  const client = useQueryClient();
  const handleError = useDirectoryError();

  return useMutation({
    networkMode: 'always',
    gcTime: 0,
    mutationFn: async (decision: 'accept' | 'decline') => {
      if (decision === 'decline') {
        await apiClient.invitations.decline(invitationId);
        return null;
      }
      return apiClient.invitations.accept(invitationId);
    },
    onError: handleError,
    onSuccess: () => client.invalidateQueries({ queryKey: organizationsKey, refetchType: 'none' }),
  });
}
