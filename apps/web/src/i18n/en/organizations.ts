export default {
  create: {
    title: 'Create your organization',
    description:
      'Keep projects and release decisions together, whether you work solo or with a team.',
    name: 'Organization name',
    example: 'Acme Studio',
    slug: 'URL slug',
    hint: 'Use lowercase letters, numbers and single hyphens.',
    submit: 'Create organization',
    invalidName: 'Enter a name between 1 and 100 characters.',
    invalidSlug:
      'Choose an available URL with up to 63 lowercase letters, numbers or single separating hyphens. Some names are reserved.',
    conflict: 'This URL is taken. Choose a different slug.',
    failed: 'Couldn’t create your organization. Check your connection and try again.',
  },
  join: {
    title: 'Join an organization',
    description:
      'Ask an organization owner or admin for an invitation link. Open it with the account shown below.',
    retry: 'Check for access',
  },
  choose: 'Choose an organization',
  unavailable: {
    title: 'Organization unavailable',
    description: 'Check the link or sign in with an account that has access.',
    back: 'Go to home',
  },
  role: 'Your role',
  roles: { owner: 'Owner', admin: 'Admin', member: 'Member' },
} as const;
