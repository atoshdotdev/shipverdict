import {
  Alert,
  Anchor,
  Button,
  Container,
  Divider,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { ArrowClockwiseIcon } from '@phosphor-icons/react';
import type { AuditEntry, Organization } from '@shipverdict/contracts';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { SignedInAccount } from '@/features/auth/components/signed-in-account';
import { OrganizationSwitcher } from '@/features/organizations/organization-switcher';
import { useAuditHistory } from './queries';

export function AuditPage({
  organization,
  user,
}: {
  organization: Organization;
  user: { id: string; name: string; email: string };
}) {
  const { t } = useTranslation('audit');
  const { t: org } = useTranslation('organizations');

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
        {organization.permissions.includes('auditLog:read') ? (
          <History organizationId={organization.id} userId={user.id} />
        ) : (
          <>
            <Title order={1} fz="h2">
              {org(($) => $.audit)}
            </Title>
            <Alert color="gray">{t(($) => $.denied)}</Alert>
          </>
        )}
        <SignedInAccount user={user} />
      </Stack>
    </Container>
  );
}

function History({ organizationId, userId }: { organizationId: string; userId: string }) {
  const { t } = useTranslation('audit');
  const { t: org } = useTranslation('organizations');
  const { query, denied } = useAuditHistory(organizationId, userId);

  if (denied) return <Alert color="gray">{t(($) => $.unavailable)}</Alert>;

  if (query.isPending) return <Skeleton height={160} />;

  const events = query.data?.pages.flatMap((page) => page.events) ?? [];

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={1} fz="h2">
          {org(($) => $.audit)}
        </Title>
        <Button
          size="xs"
          variant="default"
          leftSection={<ArrowClockwiseIcon aria-hidden />}
          loading={query.isRefetching}
          disabled={query.isFetchingNextPage}
          onClick={() => void query.refetch()}
        >
          {t(($) => $.refresh)}
        </Button>
      </Group>
      {query.isError && (
        <Alert role="alert" color="red">
          {t(($) => $.failed)}
        </Alert>
      )}
      {!query.isError && !events.length && <Alert color="gray">{t(($) => $.empty)}</Alert>}
      {events.length > 0 && (
        <Paper withBorder px="md">
          {events.map((event, index) => (
            <div key={event.id}>
              {index > 0 && <Divider />}
              <EventRow event={event} />
            </div>
          ))}
        </Paper>
      )}
      {query.hasNextPage && (
        <Button
          variant="default"
          disabled={query.isRefetching}
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {t(($) => $.older)}
        </Button>
      )}
    </Stack>
  );
}

const titles = {
  'organization.created': 'organizationCreated',
  'organization.updated': 'organizationUpdated',
  'invitation.created': 'invitationCreated',
  'invitation.resent': 'invitationResent',
  'invitation.revoked': 'invitationRevoked',
  'invitation.accepted': 'invitationAccepted',
  'invitation.declined': 'invitationDeclined',
  'member.added': 'added',
  'member.left': 'left',
  'member.suspended': 'suspended',
  'member.reactivated': 'reactivated',
  'member.removed': 'removed',
  'member.role_changed': 'roleChanged',
} as const;

function EventRow({ event }: { event: AuditEntry }) {
  const { t, i18n } = useTranslation('audit');
  const { t: org } = useTranslation('organizations');
  let summary;

  if (event.action === 'organization.updated') {
    const fields = event.changedFields.map((field) => t(($) => $.fields[field]));
    summary = t(($) => $.changed, { fields: new Intl.ListFormat(i18n.language).format(fields) });
  } else if ('invitationRef' in event) {
    summary = t(($) => $.invitedRole, { role: org(($) => $.roles[event.role]) });
  } else if ('memberId' in event) {
    const name = event.userName || event.userId;
    summary =
      event.action === 'member.role_changed'
        ? t(($) => $.transition, {
            name,
            previous: org(($) => $.roles[event.previousRole]),
            next: org(($) => $.roles[event.newRole]),
          })
        : t(($) => $.member, { name, role: org(($) => $.roles[event.role]) });
  }

  return (
    <Stack component="article" gap={4} py="md" style={{ overflowWrap: 'anywhere' }}>
      <Group justify="space-between" gap="xs">
        <Text fw={600}>{t(($) => $[titles[event.action]])}</Text>
        <Text component="time" dateTime={event.createdAt} size="xs" c="dimmed">
          {new Date(event.createdAt).toLocaleString(i18n.language)}
        </Text>
      </Group>
      {summary && <Text size="sm">{summary}</Text>}
      <Text size="sm" c="dimmed">
        {t(($) => $.actor, { name: event.actorName || event.actorUserId })}
      </Text>
      <details>
        <Text component="summary" size="xs" c="primary" style={{ cursor: 'pointer' }}>
          {t(($) => $.details)}
        </Text>
        <Stack gap={4} mt="xs">
          <Identifier label={t(($) => $.eventId)} value={event.id} />
          <Identifier label={t(($) => $.actorId)} value={event.actorUserId} />
          {'memberId' in event && (
            <>
              <Identifier label={t(($) => $.userId)} value={event.userId} />
              <Identifier label={t(($) => $.memberId)} value={event.memberId} />
            </>
          )}
          {'invitationRef' in event && (
            <Identifier label={t(($) => $.reference)} value={event.invitationRef} />
          )}
        </Stack>
      </details>
    </Stack>
  );
}

function Identifier({ label, value }: { label: string; value: string }) {
  return (
    <Text size="xs">
      {label}{' '}
      <Text span ff="monospace" inherit>
        {value}
      </Text>
    </Text>
  );
}
