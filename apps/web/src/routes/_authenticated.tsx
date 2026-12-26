import { createFileRoute, redirect } from '@tanstack/react-router';
import { AuthPending, AuthRouteError } from '@/features/auth/components/auth-status';
import { sessionQueryOptions } from '@/features/auth/queries';

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context: { queryClient } }) => {
    const session = await queryClient.query(sessionQueryOptions);

    if (!session) throw redirect({ to: '/login', replace: true });
  },
  pendingComponent: AuthPending,
  errorComponent: AuthRouteError,
});
