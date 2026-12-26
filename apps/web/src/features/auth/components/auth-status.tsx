import { Button, Skeleton } from '@mantine/core';
import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';
import { AuthPanel } from './auth-panel';

export function AuthPending() {
  return (
    <AuthPanel title="Checking sign-in" description="Loading your session and sign-in options.">
      <Skeleton height={40} width={180} aria-hidden />
    </AuthPanel>
  );
}

export function AuthRouteError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const { reset: resetQueryError } = useQueryErrorResetBoundary();

  useEffect(() => {
    resetQueryError();
  }, [resetQueryError]);

  return (
    <AuthPanel title="Couldn’t connect" description="Check your connection and try again.">
      <Button variant="default" onClick={() => void router.invalidate().then(reset)}>
        Try again
      </Button>
    </AuthPanel>
  );
}
