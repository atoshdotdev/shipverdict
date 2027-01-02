import { createFileRoute } from '@tanstack/react-router';
import { OrganizationPage } from '@/features/organizations/organization-page';

export const Route = createFileRoute('/_authenticated/$slug')({
  component: OrganizationRoute,
});

function OrganizationRoute() {
  const { slug } = Route.useParams();

  return <OrganizationPage slug={slug} />;
}
