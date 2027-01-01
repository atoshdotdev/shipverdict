import { Badge, Button, Group, Text } from '@mantine/core';
import { AuthPending } from '@/features/auth/components/auth-status';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthPanel } from '@/features/auth/components/auth-panel';
import { SignedInAccount } from '@/features/auth/components/signed-in-account';
import { useOrganization } from './queries';

export function OrganizationPage({
  user,
  slug,
}: {
  user: { id: string; name: string; email: string };
  slug: string;
}) {
  const { t } = useTranslation('organizations');
  const { data } = useOrganization(user.id, slug);

  if (data === undefined) return <AuthPending />;

  if (!data) {
    return (
      <AuthPanel
        title={t(($) => $.unavailable.title)}
        description={t(($) => $.unavailable.description)}
      >
        <Button component={Link} to="/">
          {t(($) => $.unavailable.back)}
        </Button>
        <SignedInAccount user={user} />
      </AuthPanel>
    );
  }

  return (
    <AuthPanel title={data.name}>
      <Group justify="space-between">
        <Text>{t(($) => $.role)}</Text>
        <Badge variant="light">{t(($) => $.roles[data.role])}</Badge>
      </Group>
      <SignedInAccount user={user} />
    </AuthPanel>
  );
}
