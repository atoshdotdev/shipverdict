import { Alert, Button, Group, Text } from '@mantine/core';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Link, Navigate, useNavigate } from '@tanstack/react-router';
import { isHTTPError } from 'ky';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthPanel } from '@/features/auth/components/auth-panel';
import { SignedInAccount } from '@/features/auth/components/signed-in-account';
import { SocialSignInButtons } from '@/features/auth/components/social-sign-in-buttons';
import { authProvidersQueryOptions, sessionQueryOptions } from '@/features/auth/queries';
import { useActivateOrganization } from '@/features/organizations/mutations';
import { invitationReference } from './actions';
import { useInvitationDecision } from './mutations';
import { useInvitationPreview } from './queries';

export function InvitationPage({
  hash,
  resume,
  error,
}: {
  hash: string;
  resume?: boolean;
  error?: string;
}) {
  const { t } = useTranslation('members');
  const { data: session } = useSuspenseQuery(sessionQueryOptions);
  const invitationId = invitationReference(hash);

  useEffect(() => {
    if (invitationId && resume) sessionStorage.removeItem('pendingInvitation');
  }, [invitationId, resume]);

  if (!hash && resume) {
    const saved = invitationReference(sessionStorage.getItem('pendingInvitation') ?? '');

    if (saved)
      return <Navigate to="/invitations" hash={saved} search={{ resume: true, error }} replace />;
  }

  if (!invitationId) return <Unavailable />;

  if (!session) return <InvitationSignIn id={invitationId} error={error} />;

  return (
    <AuthPanel title={t(($) => $.invitation)}>
      <InvitationReview key={session.user.id} id={invitationId} />
      <SignedInAccount user={session.user} />
    </AuthPanel>
  );
}

function InvitationSignIn({ id, error }: { id: string; error?: string }) {
  const { t } = useTranslation('members');
  const { data } = useSuspenseQuery(authProvidersQueryOptions);

  return (
    <AuthPanel title={t(($) => $.invitation)} description={t(($) => $.signIn)}>
      <SocialSignInButtons providers={data.providers} invitationId={id} oauthError={error} />
    </AuthPanel>
  );
}

function Unavailable() {
  const { t } = useTranslation('members');

  return (
    <AuthPanel title={t(($) => $.invitation)} description={t(($) => $.unavailable)}>
      <HomeLink />
    </AuthPanel>
  );
}

function HomeLink() {
  const { t } = useTranslation('members');

  return (
    <Button component={Link} to="/" replace variant="default">
      {t(($) => $.home)}
    </Button>
  );
}

function InvitationReview({ id }: { id: string }) {
  const { t, i18n } = useTranslation('members');
  const { t: org } = useTranslation('organizations');
  const navigate = useNavigate();
  const preview = useInvitationPreview(id);
  const decide = useInvitationDecision(id);
  const activate = useActivateOrganization();

  if (decide.isSuccess) {
    const joined = decide.data;
    if (!joined)
      return (
        <>
          <Text>{t(($) => $.declined)}</Text>
          <HomeLink />
        </>
      );

    if (activate.isError)
      return (
        <>
          <Alert color="yellow">{t(($) => $.joined)}</Alert>
          <Button
            renderRoot={(props) => (
              <Link {...props} to="/$slug" params={{ slug: joined.organizationSlug }} replace />
            )}
          >
            {joined.organizationName}
          </Button>
        </>
      );

    return <Text role="status">{t(($) => $.opening)}</Text>;
  }

  const error = preview.error ?? decide.error;

  if (isHTTPError(error) && [403, 404, 409].includes(error.response.status)) {
    return (
      <>
        <Alert color="gray">{t(($) => $.unavailable)}</Alert>
        <HomeLink />
      </>
    );
  }

  if (preview.isError)
    return <Button onClick={() => void preview.refetch()}>{t(($) => $.retry)}</Button>;

  if (!preview.data) return <Text role="status">{t(($) => $.loading)}</Text>;
  const invitation = preview.data;

  return (
    <>
      <div style={{ overflowWrap: 'anywhere' }}>
        <Text fw={600}>{invitation.organizationName}</Text>
        <Text>
          {t(($) => $.recipient, {
            email: invitation.email,
            role: org(($) => $.roles[invitation.role]),
          })}
        </Text>
        <Text size="sm" c="dimmed">
          {t(($) => $.expires, {
            date: new Date(invitation.expiresAt).toLocaleString(i18n.language),
          })}
        </Text>
      </div>
      {decide.isError && (
        <Alert color="red" role="alert">
          {t(($) => $.failed)}
        </Alert>
      )}
      <Group grow>
        <Button
          variant="default"
          disabled={decide.isPending}
          onClick={() => decide.mutate('decline')}
        >
          {t(($) => $.decline)}
        </Button>
        <Button
          disabled={decide.isPending}
          onClick={() =>
            decide.mutate('accept', {
              onSuccess: (joined) => {
                if (joined)
                  activate.mutate(joined.organizationId, {
                    onSuccess: ({ slug }) =>
                      void navigate({ to: '/$slug', params: { slug }, replace: true }),
                  });
              },
            })
          }
        >
          {t(($) => $.accept)}
        </Button>
      </Group>
    </>
  );
}
