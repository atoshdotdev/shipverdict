import { Button, NavLink, Stack } from '@mantine/core';
import { ArrowRightIcon } from '@phosphor-icons/react';
import { AuthPending } from '@/features/auth/components/auth-status';
import { Link, Navigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthPanel } from '@/features/auth/components/auth-panel';
import { SignedInAccount } from '@/features/auth/components/signed-in-account';
import { CreateOrganizationForm } from './create-organization-form';
import { homeOrganization } from './navigation';
import { useOrganizations } from './queries';

export function OrganizationHome({ user }: { user: { id: string; name: string; email: string } }) {
  const { t } = useTranslation('organizations');
  const { data, refetch, isFetching } = useOrganizations(user.id);

  if (!data) return <AuthPending />;

  const home = homeOrganization(data.organizations, data.activeOrganizationId);

  if (home) return <Navigate to="/$slug" params={{ slug: home.slug }} replace />;

  if (data.organizations.length > 0) {
    return (
      <AuthPanel title={t(($) => $.choose)}>
        <Stack gap="xs">
          {data.organizations.map(({ id, slug, name }) => (
            <NavLink
              key={id}
              renderRoot={(props) => <Link {...props} to="/$slug" params={{ slug }} />}
              label={name}
              description={slug}
              style={{ overflowWrap: 'anywhere' }}
              rightSection={<ArrowRightIcon aria-hidden />}
            />
          ))}
        </Stack>
        <SignedInAccount user={user} />
      </AuthPanel>
    );
  }

  if (!data.canCreate) {
    return (
      <AuthPanel title={t(($) => $.join.title)} description={t(($) => $.join.description)}>
        <Button loading={isFetching} onClick={() => void refetch()}>
          {t(($) => $.join.retry)}
        </Button>
        <SignedInAccount user={user} />
      </AuthPanel>
    );
  }

  return (
    <AuthPanel title={t(($) => $.create.title)} description={t(($) => $.create.description)}>
      <CreateOrganizationForm />
      <SignedInAccount user={user} />
    </AuthPanel>
  );
}
