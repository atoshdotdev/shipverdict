import { Alert, Button, Stack } from '@mantine/core';
import type { AuthProvider } from '@shipverdict/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { authClient } from '@/lib/auth-client';
import googleIcon from '../assets/google.svg';

const providerDetails: Record<AuthProvider, { name: string; icon: string }> = {
  google: { name: 'Google', icon: googleIcon },
};

export function SocialSignInButtons({
  providers,
  oauthError,
  organization,
  invitationId,
}: {
  providers: readonly AuthProvider[];
  oauthError?: string;
  organization?: string;
  invitationId?: string;
}) {
  const { t } = useTranslation('auth');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [signInFailed, setSignInFailed] = useState<boolean>();
  const failure = signInFailed ?? Boolean(oauthError);

  async function signIn(provider: AuthProvider) {
    setIsSigningIn(true);
    setSignInFailed(false);
    try {
      if (invitationId) sessionStorage.setItem('pendingInvitation', invitationId);

      const { error } = await authClient.signIn.social({
        provider,
        callbackURL: invitationId
          ? '/invitations?resume=true'
          : organization
            ? `/${organization}`
            : '/',
        errorCallbackURL: invitationId
          ? '/invitations?resume=true'
          : organization
            ? `/login?organization=${organization}`
            : '/login',
      });
      setSignInFailed(Boolean(error));
    } catch {
      setSignInFailed(true);
    } finally {
      setIsSigningIn(false);
    }
  }

  if (providers.length === 0) {
    return (
      <Alert color="gray" title={t(($) => $.signIn.unavailableTitle)}>
        {t(($) => $.signIn.unavailableDescription)}
      </Alert>
    );
  }

  return (
    <Stack gap="md">
      {failure && (
        <Alert color="red" title={t(($) => $.signIn.errorTitle)} role="alert">
          {t(($) => $.signIn.errorDescription)}
        </Alert>
      )}
      <Stack gap="sm">
        {providers.map((provider) => (
          <Button
            key={provider}
            type="button"
            variant="default"
            leftSection={<img src={providerDetails[provider].icon} width={20} height={20} alt="" />}
            disabled={isSigningIn}
            aria-busy={isSigningIn}
            onClick={() => void signIn(provider)}
          >
            {t(($) => $.signIn.continueWith, { provider: providerDetails[provider].name })}
          </Button>
        ))}
      </Stack>
    </Stack>
  );
}
