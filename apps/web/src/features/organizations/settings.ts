import type { CreateOrganization, UpdateOrganization } from '@shipverdict/contracts';

export function organizationChanges(
  original: CreateOrganization,
  values: CreateOrganization,
): UpdateOrganization {
  const name = values.name.trim();

  return {
    ...(name !== original.name && { name }),
    ...(values.slug !== original.slug && { slug: values.slug }),
  };
}
