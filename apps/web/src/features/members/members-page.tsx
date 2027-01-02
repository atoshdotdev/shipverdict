import { Anchor, Container, Group, Paper, Stack, Tabs, Title } from '@mantine/core';
import type { Organization } from '@shipverdict/contracts';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { SignedInAccount } from '@/features/auth/components/signed-in-account';
import { OrganizationSwitcher } from '@/features/organizations/organization-switcher';
import { Invitations } from './invitations';
import { MemberList } from './member-list';

export function MembersPage({
  organization,
  user,
}: {
  organization: Organization;
  user: { id: string; name: string; email: string };
}) {
  const { t } = useTranslation('members');
  const canInvite = organization.permissions.includes('invitation:create');
  const list = <MemberList organizationId={organization.id} userId={user.id} />;

  return (
    <Container component="main" size="sm" py="xl">
      <Stack gap="lg">
        <Group justify="space-between">
          <Anchor
            renderRoot={(props) => (
              <Link {...props} to="/$slug" params={{ slug: organization.slug }} />
            )}
            style={{ overflowWrap: 'anywhere' }}
          >
            {organization.name}
          </Anchor>
          <OrganizationSwitcher userId={user.id} currentId={organization.id} />
        </Group>
        <Title order={1} fz="h2">
          {t(($) => $.title)}
        </Title>
        <Paper withBorder p="md">
          {canInvite ? (
            <Tabs defaultValue="members" keepMounted={false}>
              <Tabs.List mb="md">
                <Tabs.Tab value="members">{t(($) => $.members)}</Tabs.Tab>
                <Tabs.Tab value="invitations">{t(($) => $.invitations)}</Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="members">{list}</Tabs.Panel>
              <Tabs.Panel value="invitations">
                <Invitations key={organization.role} organization={organization} userId={user.id} />
              </Tabs.Panel>
            </Tabs>
          ) : (
            list
          )}
        </Paper>
        <SignedInAccount user={user} />
      </Stack>
    </Container>
  );
}
