import { useSuspenseQuery } from '@tanstack/react-query';
import { sessionQueryOptions } from '@/features/auth/queries';
import { createFileRoute, Navigate } from '@tanstack/react-router';
import { OrganizationPage } from '@/features/organizations/organization-page';

export const Route = createFileRoute('/_authenticated/$slug')({
  component: OrganizationRoute,
});

function OrganizationRoute() {
  const { slug } = Route.useParams();
  const { data: session } = useSuspenseQuery(sessionQueryOptions);

  if (!session) return <Navigate to="/login" replace />;

  return <OrganizationPage user={session.user} slug={slug} />;
}
