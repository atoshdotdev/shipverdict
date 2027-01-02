import { Alert, Badge, Button, Group, Text } from '@mantine/core';
import { GearIcon } from '@phosphor-icons/react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Link, Navigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthPending } from '@/features/auth/components/auth-status';
import { AuthPanel } from '@/features/auth/components/auth-panel';
import { SignedInAccount } from '@/features/auth/components/signed-in-account';
import { sessionQueryOptions } from '@/features/auth/queries';
import { AuditPage } from '@/features/audit/audit-page';
import { MembersPage } from '@/features/members/members-page';
import { OrganizationForm } from './organization-form';
import { OrganizationSwitcher } from './organization-switcher';
import { useOrganization } from './queries';

type OrganizationView = 'overview' | 'settings' | 'members' | 'audit';

export function OrganizationPage({
  slug,
  view = 'overview',
}: {
  slug: string;
  view?: OrganizationView;
}) {
  const { data: session } = useSuspenseQuery(sessionQueryOptions);
  if (!session) return <Navigate to="/login" replace />;
  return <OrganizationContent user={session.user} slug={slug} view={view} />;
}

function OrganizationContent({
  user,
  slug,
  view,
}: {
  user: { id: string; name: string; email: string };
  slug: string;
  view: OrganizationView;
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

  const canReadAudit = data.permissions.includes('auditLog:read');

  if (view === 'audit') {
    return <AuditPage key={data.id} organization={data} user={user} />;
  }

  const canReadMembers = data.permissions.includes('member:read');

  if (view === 'members' && canReadMembers) {
    return <MembersPage key={data.id} organization={data} user={user} />;
  }

  const settings = view === 'settings';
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
      {canReadMembers && (
        <Button
          variant="default"
          renderRoot={(props) => <Link {...props} to="/$slug/settings/members" params={{ slug }} />}
        >
          {t(($) => $.members)}
        </Button>
      )}
      {canReadAudit && (
        <Button
          variant="default"
          renderRoot={(props) => <Link {...props} to="/$slug/settings/audit" params={{ slug }} />}
        >
          {t(($) => $.audit)}
        </Button>
      )}
      <SignedInAccount user={user} />
    </AuthPanel>
  );
}
