import ky from 'ky';
import { expect, test } from 'vite-plus/test';
import { createApiClient } from '../index.ts';

test('invitation client normalizes email and sends invitation IDs only in request bodies', async () => {
  const id = crypto.randomUUID();
  const prefix = 'https://example.test/api';
  const input = { email: 'user@example.test', role: 'member' } as const;
  const invitation = {
    ...input,
    id,
    organizationId: 'org',
    expiresAt: new Date().toISOString(),
    link: 'https://example.test/invitations#' + id,
  };
  const preview = { ...invitation, organizationName: 'Example', organizationSlug: 'example' };
  const requests: unknown[] = [];
  const client = createApiClient(
    ky.create({
      prefix,
      fetch: async (input) => {
        const request = new Request(input);
        const path = new URL(request.url).pathname;
        requests.push([request.method, path, request.body ? await request.json() : null]);
        if (request.method === 'GET') return Response.json({ invitations: [invitation] });
        if (path.endsWith('/preview')) return Response.json(preview);
        if (path.endsWith('/accept')) return Response.json({ ...preview, memberId: 'member' });
        if (path.endsWith('/decline')) return Response.json({ status: 'declined' });
        if (path.endsWith('/revoke')) return Response.json({ status: 'revoked' });
        return Response.json(invitation);
      },
    }),
  ).invitations;
  await client.create('org', { ...input, email: ' User@Example.test ' });
  await client.list('org');
  await client.resend('org', id);
  await client.revoke('org', id);
  await client.preview(id);
  await client.accept(id);
  await client.decline(id);
  const ref = { invitationId: id };
  const path = '/api/organizations/org/invitations';
  expect(requests).toEqual([
    ['POST', path, input],
    ['GET', path, null],
    ['POST', path + '/resend', ref],
    ['POST', path + '/revoke', ref],
    ['POST', '/api/invitations/preview', ref],
    ['POST', '/api/invitations/accept', ref],
    ['POST', '/api/invitations/decline', ref],
  ]);
});
