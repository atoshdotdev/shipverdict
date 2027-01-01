import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authClient } from '@/lib/auth-client';
import { sessionQueryOptions } from './queries';

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      const { error } = await authClient.signOut();

      if (error) throw new Error('Unable to sign out');
    },
    onSuccess: async () => {
      const { queryKey } = sessionQueryOptions;
      // Cancelled session checks should resolve with the signed-out state.
      queryClient.setQueryData(queryKey, null);
      await queryClient.cancelQueries({ queryKey, exact: true });
    },
  });
}
