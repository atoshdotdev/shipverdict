import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, redirect } from '@tanstack/react-router';
import { AuthPending, AuthRouteError } from '@/features/auth/components/auth-status';
import { SignInPage } from '@/features/auth/components/sign-in-page';
import { authProvidersQueryOptions, sessionQueryOptions } from '@/features/auth/queries';

export const Route = createFileRoute('/login')({
  validateSearch: (search) => ({
    ...(typeof search.error === 'string' && { error: search.error }),
  }),
  beforeLoad: async ({ context: { queryClient } }) => {
    const session = await queryClient.query(sessionQueryOptions);

    if (session) throw redirect({ to: '/', replace: true });
  },
  loader: async ({ context: { queryClient } }) => {
    await queryClient.query(authProvidersQueryOptions);
  },
  pendingComponent: AuthPending,
  errorComponent: AuthRouteError,
  component: LoginRoute,
});

function LoginRoute() {
  const { data } = useSuspenseQuery(authProvidersQueryOptions);
  const { error } = Route.useSearch();

  return <SignInPage providers={data.providers} oauthError={error} />;
}
