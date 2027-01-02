import { createFileRoute } from '@tanstack/react-router';
import { OrganizationPage } from '@/features/organizations/organization-page';

export const Route = createFileRoute('/_authenticated/$slug_/settings_/members')({
  component: MembersRoute,
});

function MembersRoute() {
  const { slug } = Route.useParams();

  return <OrganizationPage slug={slug} view="members" />;
}
