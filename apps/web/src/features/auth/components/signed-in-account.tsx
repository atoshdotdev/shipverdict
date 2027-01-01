import { Alert, Button, Divider, Group, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useSignOut } from '../mutations';

export function SignedInAccount({ user }: { user: { name: string; email: string } }) {
  const { t } = useTranslation('auth');
  const signOut = useSignOut();

  return (
    <Stack gap="sm">
      <Divider />
      <Group justify="space-between" gap="xs">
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
        <Button
          size="xs"
          variant="default"
          loading={signOut.isPending}
          onClick={() => signOut.mutate()}
        >
          {t(($) => $.account.signOut)}
        </Button>
      </Group>
    </Stack>
  );
}
