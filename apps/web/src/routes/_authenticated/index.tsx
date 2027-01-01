import { useSuspenseQuery } from '@tanstack/react-query';
import { sessionQueryOptions } from '@/features/auth/queries';
import { createFileRoute, Navigate } from '@tanstack/react-router';
import { OrganizationHome } from '@/features/organizations/organization-home';

export const Route = createFileRoute('/_authenticated/')({
  component: HomeRoute,
});

function HomeRoute() {
  const { data: session } = useSuspenseQuery(sessionQueryOptions);

  if (!session) return <Navigate to="/login" replace />;

  return <OrganizationHome user={session.user} />;
}
