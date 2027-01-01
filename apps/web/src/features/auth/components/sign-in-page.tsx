import type { AuthProvider } from '@shipverdict/contracts';
import { useTranslation } from 'react-i18next';
import { AuthPanel } from './auth-panel';
import { SocialSignInButtons } from './social-sign-in-buttons';

export function SignInPage({
  providers,
  oauthError,
  organization,
}: {
  providers: readonly AuthProvider[];
  oauthError?: string;
  organization?: string;
}) {
  const { t } = useTranslation('auth');
  return (
    <AuthPanel
      title={t(($) => $.signIn.title)}
      description={providers.length > 0 ? t(($) => $.signIn.description) : undefined}
    >
      <SocialSignInButtons
        providers={providers}
        oauthError={oauthError}
        organization={organization}
      />
    </AuthPanel>
  );
}
