import { Alert, Badge, Button, Group, Text } from '@mantine/core';
import { GearIcon } from '@phosphor-icons/react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Link, Navigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthPending } from '@/features/auth/components/auth-status';
import { AuthPanel } from '@/features/auth/components/auth-panel';
import { SignedInAccount } from '@/features/auth/components/signed-in-account';
import { sessionQueryOptions } from '@/features/auth/queries';
import { OrganizationForm } from './organization-form';
import { OrganizationSwitcher } from './organization-switcher';
import { useOrganization } from './queries';

export function OrganizationPage({ slug, settings = false }: { slug: string; settings?: boolean }) {
  const { data: session } = useSuspenseQuery(sessionQueryOptions);
  if (!session) return <Navigate to="/login" replace />;
  return <OrganizationContent user={session.user} slug={slug} settings={settings} />;
}

function OrganizationContent({
  user,
  slug,
  settings,
}: {
  user: { id: string; name: string; email: string };
  slug: string;
  settings: boolean;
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

  const canEdit = data.permissions.includes('organization:update');

  return (
    <AuthPanel title={settings ? t(($) => $.settings.title) : data.name}>
      <Group justify="space-between">
        {settings ? (
          <Text fw={600} style={{ overflowWrap: 'anywhere' }}>
            {data.name}
          </Text>
        ) : (
          <Text>{t(($) => $.role)}</Text>
        )}
        <Badge variant="light">{t(($) => $.roles[data.role])}</Badge>
      </Group>
      <OrganizationSwitcher key={data.id} userId={user.id} currentId={data.id} />
      {settings ? (
        <>
          {canEdit ? (
            <OrganizationForm key={data.id} organization={data} />
          ) : (
            <Alert color="gray">{t(($) => $.settings.denied)}</Alert>
          )}
          <Button
            variant="subtle"
            renderRoot={(props) => <Link {...props} to="/$slug" params={{ slug }} />}
          >
            {t(($) => $.settings.back)}
          </Button>
        </>
      ) : (
        canEdit && (
          <Button
            leftSection={<GearIcon aria-hidden />}
            renderRoot={(props) => <Link {...props} to="/$slug/settings" params={{ slug }} />}
          >
            {t(($) => $.settings.title)}
          </Button>
        )
      )}
      <SignedInAccount user={user} />
    </AuthPanel>
  );
}
