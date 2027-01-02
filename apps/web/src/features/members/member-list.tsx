import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  Menu,
  Modal,
  Skeleton,
  Stack,
  Text,
} from '@mantine/core';
import type { Member, MembershipChange } from '@shipverdict/contracts';
import { useNavigate } from '@tanstack/react-router';
import { isHTTPError } from 'ky';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { memberChanges } from './actions';
import { useChangeMember } from './mutations';
import { useMembers } from './queries';

export function MemberList({ organizationId, userId }: { organizationId: string; userId: string }) {
  const { t } = useTranslation('members');
  const { t: org } = useTranslation('organizations');
  const navigate = useNavigate();
  const list = useMembers(organizationId, userId);
  const mutation = useChangeMember(organizationId);
  const [pending, setPending] = useState<{ member: Member; change: MembershipChange }>();
  const label = (change: MembershipChange) =>
    change.action === 'member:update'
      ? t(($) => $.changeRole, { role: org(($) => $.roles[change.role]) })
      : t(($) => $.actions[change.action], { nsSeparator: false });

  const close = () => {
    if (!mutation.isPending) {
      setPending(undefined);
      mutation.reset();
    }
  };

  if (list.isError) return <Button onClick={() => void list.refetch()}>{t(($) => $.retry)}</Button>;

  if (!list.data) return <Skeleton height={60} />;

  const members = list.data.pages.flatMap((page) => page.members);
  const status = isHTTPError(mutation.error) ? mutation.error.response.status : undefined;

  return (
    <Stack gap="sm">
      {members.map((member) => {
        const changes = memberChanges(member);
        return (
          <Group key={member.id} wrap="nowrap" justify="space-between">
            <Stack gap={2} miw={0}>
              <Text fw={500} style={{ overflowWrap: 'anywhere' }}>
                {member.name || member.userId} {member.isSelf && t(($) => $.you)}
              </Text>
              <Group gap="xs">
                <Text size="sm" c="dimmed">
                  {org(($) => $.roles[member.role])}
                </Text>
                {member.suspended && <Badge color="gray">{t(($) => $.suspended)}</Badge>}
              </Group>
            </Stack>
            {member.isSelf && member.role === 'owner' && changes.length === 0 && (
              <Text size="xs" c="dimmed" maw="50%">
                {t(($) => $.lastOwner)}
              </Text>
            )}
            {changes.length > 0 && (
              <Menu position="bottom-end">
                <Menu.Target>
                  <Button
                    variant="default"
                    size="xs"
                    aria-label={t(($) => $.manageName, { name: member.name || member.userId })}
                  >
                    {t(($) => $.manage)}
                  </Button>
                </Menu.Target>
                <Menu.Dropdown>
                  {changes.map((change) => (
                    <Menu.Item
                      key={change.action === 'member:update' ? change.role : change.action}
                      color={
                        change.action === 'member:delete' || change.action === 'member:leave'
                          ? 'red'
                          : undefined
                      }
                      onClick={() => setPending({ member, change })}
                    >
                      {label(change)}
                    </Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>
            )}
          </Group>
        );
      })}
      {list.hasNextPage && (
        <Button
          variant="default"
          loading={list.isFetchingNextPage}
          onClick={() => void list.fetchNextPage()}
        >
          {t(($) => $.more)}
        </Button>
      )}
      <Modal
        opened={!!pending}
        onClose={close}
        title={pending && label(pending.change)}
        closeButtonProps={{ 'aria-label': t(($) => $.cancel) }}
      >
        {pending && (
          <Stack>
            <Text style={{ overflowWrap: 'anywhere' }}>
              {t(($) => $.identity, { name: pending.member.name, id: pending.member.userId })}
            </Text>
            <Text>{t(($) => $.effects[pending.change.action], { nsSeparator: false })}</Text>
            {mutation.isError && (
              <Alert role="alert" color="red">
                {status === 403
                  ? t(($) => $.permission)
                  : status === 409 || status === 404
                    ? t(($) => $.changed)
                    : t(($) => $.failed)}
              </Alert>
            )}
            <Divider />
            <Group justify="flex-end">
              <Button variant="default" onClick={close} disabled={mutation.isPending}>
                {t(($) => $.cancel)}
              </Button>
              <Button
                loading={mutation.isPending}
                onClick={() =>
                  mutation.mutate(pending.change, {
                    onSuccess: () => {
                      setPending(undefined);

                      if (pending.change.action === 'member:leave')
                        void navigate({ to: '/', replace: true });
                    },
                  })
                }
              >
                {label(pending.change)}
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}
