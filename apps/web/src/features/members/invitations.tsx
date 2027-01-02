import {
  Alert,
  Button,
  Divider,
  Group,
  Modal,
  NativeSelect,
  Skeleton,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { schemaResolver, useForm } from '@mantine/form';
import {
  createInvitation,
  type CreateInvitation,
  type Invitation,
  type Organization,
} from '@shipverdict/contracts';
import { isHTTPError } from 'ky';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useChangeInvitation } from './mutations';
import { useInvitations } from './queries';

const actions = ['resend', 'revoke'] as const;
const resolve = schemaResolver(createInvitation.body, { sync: true });

export function Invitations({
  organization,
  userId,
}: {
  organization: Organization;
  userId: string;
}) {
  const { t, i18n } = useTranslation('members');
  const { t: org } = useTranslation('organizations');
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const list = useInvitations(organization.id, userId);
  const mutation = useChangeInvitation(organization.id);
  const [pending, setPending] = useState<{ invitation: Invitation; action: 'resend' | 'revoke' }>();
  const form = useForm<CreateInvitation>({
    initialValues: { email: '', role: 'member' },
    validate: (values) => {
      const errors = resolve(values);
      if (errors.email) errors.email = t(($) => $.invalidEmail);
      if (errors.role) errors.role = t(($) => $.permission);
      return errors;
    },
  });
  const emailProps = form.getInputProps('email');
  const roleProps = form.getInputProps('role');

  const close = () => {
    if (!mutation.isPending) {
      setPending(undefined);
      mutation.reset();
    }
  };

  const error = mutation.isError && (
    <Alert role="alert" color="red">
      {isHTTPError(mutation.error) && mutation.error.response.status === 409
        ? t(($) => $.duplicate)
        : t(($) => $.failed)}
    </Alert>
  );

  if (list.isError) return <Button onClick={() => void list.refetch()}>{t(($) => $.retry)}</Button>;

  if (!list.data) return <Skeleton height={80} />;

  return (
    <Stack>
      <form
        noValidate
        onSubmit={form.onSubmit((input) =>
          mutation.mutate({ action: 'create', input }, { onSuccess: () => form.reset() }),
        )}
      >
        <Stack gap="xs">
          <Text size="sm" c="dimmed">
            {t(($) => $.manual)}
          </Text>
          <Group align="end">
            <TextInput
              type="email"
              required
              label={t(($) => $.email)}
              {...emailProps}
              flex="1 1 12rem"
              disabled={mutation.isPending}
            />
            {organization.role === 'owner' && (
              <NativeSelect
                label={t(($) => $.role)}
                {...roleProps}
                disabled={mutation.isPending}
                data={['member', 'admin'].map((value) => ({
                  value,
                  label:
                    value === 'member' ? org(($) => $.roles.member) : org(($) => $.roles.admin),
                }))}
              />
            )}
            <Button type="submit" disabled={mutation.isPending}>
              {t(($) => $.invite)}
            </Button>
          </Group>
          {!pending && error}
        </Stack>
      </form>
      <Divider />
      {!list.data.invitations.length && (
        <Text c="dimmed" size="sm">
          {t(($) => $.empty)}
        </Text>
      )}
      {list.data.invitations.map((invitation) => {
        const expired = Date.parse(invitation.expiresAt) <= now;
        return (
          <Stack key={invitation.id} gap="xs">
            <div>
              <Text fw={500} style={{ overflowWrap: 'anywhere' }}>
                {invitation.email}
              </Text>
              <Text size="sm" c="dimmed">
                {t(($) => $.invitationStatus, {
                  role: org(($) => $.roles[invitation.role]),
                  expiry: expired
                    ? t(($) => $.expired)
                    : t(($) => $.expires, {
                        date: new Date(invitation.expiresAt).toLocaleString(i18n.language),
                      }),
                })}
              </Text>
            </div>
            <Group gap="xs">
              {!expired && <CopyLink link={invitation.link} disabled={mutation.isPending} />}
              {actions.map((action) => (
                <Button
                  key={action}
                  variant="default"
                  size="xs"
                  disabled={mutation.isPending}
                  onClick={() => {
                    mutation.reset();
                    setPending({ invitation, action });
                  }}
                >
                  {t(($) => $[action])}
                </Button>
              ))}
            </Group>
          </Stack>
        );
      })}
      <Modal
        opened={!!pending}
        onClose={close}
        title={pending && t(($) => $[pending.action])}
        closeButtonProps={{ 'aria-label': t(($) => $.cancel) }}
      >
        {pending && (
          <Stack>
            <Text style={{ overflowWrap: 'anywhere' }}>{pending.invitation.email}</Text>
            <Text>
              {pending.action === 'resend' ? t(($) => $.replaceHint) : t(($) => $.revokeHint)}
            </Text>
            {error}
            <Group justify="flex-end">
              <Button variant="default" onClick={close} disabled={mutation.isPending}>
                {t(($) => $.cancel)}
              </Button>
              <Button
                loading={mutation.isPending}
                onClick={() =>
                  mutation.mutate(
                    { action: pending.action, id: pending.invitation.id },
                    { onSuccess: () => setPending(undefined) },
                  )
                }
              >
                {t(($) => $[pending.action])}
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}

function CopyLink({ link, disabled }: { link: string; disabled: boolean }) {
  const { t } = useTranslation('members');
  const [status, setStatus] = useState<'copy' | 'copied' | 'copyFailed'>('copy');

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('copied');
    } catch {
      setStatus('copyFailed');
    }
  }

  return (
    <>
      <Button size="xs" variant="light" disabled={disabled} onClick={() => void copy()}>
        {t(($) => $[status])}
      </Button>
      {status === 'copyFailed' && (
        <TextInput
          readOnly
          value={link}
          aria-label={t(($) => $.copy)}
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </>
  );
}
