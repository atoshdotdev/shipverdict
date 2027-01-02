import { getOrganization, type Organization } from '@shipverdict/contracts';

export function organizationSlug(value: unknown) {
  return getOrganization.params.safeParse({ slug: value }).data?.slug;
}

const destinations = [
  '/$slug',
  '/$slug/settings',
  '/$slug/settings/members',
  '/$slug/settings/audit',
] as const;

export function organizationRoute(value: unknown) {
  if (typeof value !== 'string') return undefined;

  const slug = organizationSlug(value.split('/')[0]);

  if (!slug) return undefined;

  const to = destinations.find((path) => path.replace('$slug', slug) === '/' + value);

  return to && { to, params: { slug } };
}

export function organizationDestination(value: unknown) {
  return typeof value === 'string' && organizationRoute(value) ? value : undefined;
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
