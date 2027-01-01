import { getOrganization, type Organization } from '@shipverdict/contracts';

export function organizationSlug(value: unknown) {
  return getOrganization.params.safeParse({ slug: value }).data?.slug;
}

export function homeOrganization(
  organizations: readonly Pick<Organization, 'id' | 'slug'>[],
  activeOrganizationId: string | null,
) {
  if (organizations.length === 1) return organizations[0];

  return organizations.find(({ id }) => id === activeOrganizationId);
}

export function suggestSlug(name: string) {
  return name
    .normalize('NFKD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-/, '')
    .slice(0, 63)
    .replace(/-$/, '');
}
