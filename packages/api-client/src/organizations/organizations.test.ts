import ky, { SchemaValidationError } from 'ky';
import { expect, test } from 'vite-plus/test';
import { createApiClient } from '../index.ts';

const prefix = 'https://example.test/api';
const org = {
  id: 'org-1',
  name: 'Example',
  slug: 'example',
  role: 'owner',
  permissions: ['organization:read'],
};

test('organization operations use the configured prefix, request bodies and response schemas', async () => {
  const requests: unknown[] = [];
  const list = { organizations: [org], activeOrganizationId: org.id, canCreate: true };
  const client = createApiClient(
    ky.create({
      prefix,
      fetch: async (input) => {
        const request = new Request(input);
        requests.push([
          request.method,
          new URL(request.url).pathname,
          request.body ? await request.json() : null,
        ]);
        if (request.url === prefix + '/organizations' && request.method === 'GET')
          return Response.json(list);
        return Response.json(org, { status: request.method === 'POST' ? 201 : 200 });
      },
    }),
  ).organizations;

  expect(await client.list()).toEqual(list);
  expect(await client.getBySlug(org.slug)).toEqual(org);
  expect(await client.create({ name: ' Example ', slug: org.slug })).toEqual(org);
  expect(await client.update(org.id, { name: org.name })).toEqual(org);
  expect(await client.activate(org.id)).toEqual(org);
  expect(requests).toEqual([
    ['GET', '/api/organizations', null],
    ['GET', '/api/organizations/by-slug/example', null],
    ['POST', '/api/organizations', { name: org.name, slug: org.slug }],
    ['PATCH', '/api/organizations/org-1', { name: org.name }],
    ['PUT', '/api/organizations/active', { organizationId: org.id }],
  ]);
});

test('organization responses must use recognized permissions', async () => {
  const http = ky.create({
    prefix,
    fetch: async () => Response.json({ ...org, permissions: ['unknown'] }),
  });
  await expect(createApiClient(http).organizations.getBySlug('example')).rejects.toBeInstanceOf(
    SchemaValidationError,
  );
});
