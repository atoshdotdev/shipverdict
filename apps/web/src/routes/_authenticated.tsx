import { createFileRoute, redirect } from '@tanstack/react-router';
import { organizationDestination } from '@/features/organizations/navigation';
import { AuthPending, AuthRouteError } from '@/features/auth/components/auth-status';
import { sessionQueryOptions } from '@/features/auth/queries';

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context: { queryClient }, location }) => {
    const session = await queryClient.query(sessionQueryOptions);

    if (!session) {
      const organization = organizationDestination(location.pathname.slice(1));

      throw redirect({ to: '/login', search: { organization }, replace: true });
    }
  },
  pendingComponent: AuthPending,
  errorComponent: AuthRouteError,
});
