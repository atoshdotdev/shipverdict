import { Alert, Button, Stack, Text } from '@mantine/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { authClient } from '@/lib/auth-client';
import { sessionQueryOptions } from '../queries';
import { AuthPanel } from './auth-panel';

export function SignedInAccount({ user }: { user: { name: string; email: string } }) {
  const { t } = useTranslation('auth');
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
    <AuthPanel title={t(($) => $.account.title)}>
      <Stack gap="lg" align="flex-start">
        <div style={{ overflowWrap: 'anywhere' }}>
          {user.name && <Text fw={600}>{user.name}</Text>}
          <Text size="sm" c="dimmed">
            {user.email}
          </Text>
        </div>
        {signOut.isError && (
          <Alert role="alert" color="red">
            {t(($) => $.account.signOutError)}
          </Alert>
        )}
        <Button variant="default" loading={signOut.isPending} onClick={() => signOut.mutate()}>
          {t(($) => $.account.signOut)}
        </Button>
      </Stack>
    </AuthPanel>
  );
}
