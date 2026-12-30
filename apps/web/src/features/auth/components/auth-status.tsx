import { Button, Skeleton } from '@mantine/core';
import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthPanel } from './auth-panel';

export function AuthPending() {
  const { t } = useTranslation('auth');

  return (
    <AuthPanel title={t(($) => $.pending.title)} description={t(($) => $.pending.description)}>
      <Skeleton height={40} width={180} aria-hidden />
    </AuthPanel>
  );
}

export function AuthRouteError({ reset }: { reset: () => void }) {
  const { t } = useTranslation('auth');
  const { t: tCommon } = useTranslation();
  const router = useRouter();
  const { reset: resetQueryError } = useQueryErrorResetBoundary();

  useEffect(() => {
    resetQueryError();
  }, [resetQueryError]);

  return (
    <AuthPanel
      title={t(($) => $.connectionError.title)}
      description={t(($) => $.connectionError.description)}
    >
      <Button variant="default" onClick={() => void router.invalidate().then(reset)}>
        {tCommon(($) => $.tryAgain)}
      </Button>
    </AuthPanel>
  );
}
