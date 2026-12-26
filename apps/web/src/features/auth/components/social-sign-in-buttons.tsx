import { Alert, Button, Stack } from '@mantine/core';
import type { AuthProvider } from '@shipverdict/contracts';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import googleIcon from '../assets/google.svg';

const providerDetails: Record<AuthProvider, { name: string; icon: string }> = {
  google: { name: 'Google', icon: googleIcon },
};

export function SocialSignInButtons({
  providers,
  oauthError,
}: {
  providers: readonly AuthProvider[];
  oauthError?: string;
}) {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [signInFailed, setSignInFailed] = useState<boolean>();
  const failure = signInFailed ?? Boolean(oauthError);

  async function signIn(provider: AuthProvider) {
    setIsSigningIn(true);
    setSignInFailed(false);
    try {
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL: '/',
        errorCallbackURL: '/login',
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
      <Alert color="gray" title="Sign-in unavailable">
        Ask your instance administrator to enable a sign-in provider.
      </Alert>
    );
  }

  return (
    <Stack gap="md">
      {failure && (
        <Alert color="red" title="Sign-in didn’t complete" role="alert">
          Try signing in again.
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
            Continue with {providerDetails[provider].name}
          </Button>
        ))}
      </Stack>
    </Stack>
  );
}
