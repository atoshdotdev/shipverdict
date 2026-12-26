import type { AuthProvider } from '@shipverdict/contracts';
import { AuthPanel } from './auth-panel';
import { SocialSignInButtons } from './social-sign-in-buttons';

export function SignInPage({
  providers,
  oauthError,
}: {
  providers: readonly AuthProvider[];
  oauthError?: string;
}) {
  return (
    <AuthPanel
      title="Sign in to ShipVerdict"
      description={
        providers.length > 0
          ? 'You can also create a ShipVerdict account with any option below.'
          : undefined
      }
    >
      <SocialSignInButtons providers={providers} oauthError={oauthError} />
    </AuthPanel>
  );
}
