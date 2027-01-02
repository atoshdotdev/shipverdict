import { createFileRoute, useLocation } from '@tanstack/react-router';
import { AuthPending, AuthRouteError } from '@/features/auth/components/auth-status';
import { InvitationPage } from '@/features/members/invitation-page';

export const Route = createFileRoute('/invitations')({
  validateSearch: (search) => ({
    ...(search.resume === true && { resume: true }),
    ...(typeof search.error === 'string' && { error: search.error }),
  }),
  pendingComponent: AuthPending,
  errorComponent: AuthRouteError,
  component: InvitationRoute,
});

function InvitationRoute() {
  const hash = useLocation({ select: (location) => location.hash });
  const { resume, error } = Route.useSearch();

  return <InvitationPage key={hash} hash={hash} resume={resume} error={error} />;
}
