import { Alert, Button, Stack, Text } from '@mantine/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authClient } from '@/lib/auth-client';
import { sessionQueryOptions } from '../queries';
import { AuthPanel } from './auth-panel';

export function SignedInAccount({ user }: { user: { name: string; email: string } }) {
  const queryClient = useQueryClient();
  const signOut = useMutation({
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

  return (
    <AuthPanel title="Your account">
      <Stack gap="lg" align="flex-start">
        <div style={{ overflowWrap: 'anywhere' }}>
          {user.name && <Text fw={600}>{user.name}</Text>}
          <Text size="sm" c="dimmed">
            {user.email}
          </Text>
        </div>
        {signOut.isError && (
          <Alert role="alert" color="red">
            Couldn’t sign out. Try again.
          </Alert>
        )}
        <Button variant="default" loading={signOut.isPending} onClick={() => signOut.mutate()}>
          Sign out
        </Button>
      </Stack>
    </AuthPanel>
  );
}
