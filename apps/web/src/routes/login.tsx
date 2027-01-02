import { organizationDestination } from '@/features/organizations/navigation';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, redirect } from '@tanstack/react-router';
import { AuthPending, AuthRouteError } from '@/features/auth/components/auth-status';
import { SignInPage } from '@/features/auth/components/sign-in-page';
import { authProvidersQueryOptions, sessionQueryOptions } from '@/features/auth/queries';

export const Route = createFileRoute('/login')({
  validateSearch: (search) => {
    const organization = organizationDestination(search.organization);

    return {
      ...(organization && { organization }),
      ...(typeof search.error === 'string' && { error: search.error }),
    };
  },
  beforeLoad: async ({ context: { queryClient }, search }) => {
    const session = await queryClient.query(sessionQueryOptions);

    if (session && search.organization) {
      const [slug, settings, members] = search.organization.split('/');

      throw redirect({
        to: members ? '/$slug/settings/members' : settings ? '/$slug/settings' : '/$slug',
        params: { slug },
        replace: true,
      });
    }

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
  const { error, organization } = Route.useSearch();

  return <SignInPage providers={data.providers} oauthError={error} organization={organization} />;
}
