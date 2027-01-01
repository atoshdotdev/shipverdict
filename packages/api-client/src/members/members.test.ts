import ky from 'ky';
import { expect, test } from 'vite-plus/test';
import { createApiClient } from '../index.ts';

test('members client scopes pagination and changes to the organization', async () => {
  const http = ky.create({
    prefix: 'https://example.test/api',
    fetch: async (input) => {
      const request = new Request(input);
      const url = new URL(request.url);
      if (request.method === 'GET') {
        expect(url.pathname).toBe('/api/organizations/org/members');
        expect(url.searchParams.get('cursor')).toBe('first');
        expect(url.searchParams.get('limit')).toBe('10');
        return Response.json({ members: [], nextCursor: null });
      }
      expect(url.pathname).toBe('/api/organizations/org/members/actions');
      expect(await request.json()).toEqual({ action: 'member:leave' });
      return Response.json({ action: 'member:leave', memberId: 'self' });
    },
  });
  const { members } = createApiClient(http);
  expect(await members.list('org', { cursor: 'first', limit: 10 })).toEqual({
    members: [],
    nextCursor: null,
  });
  expect(await members.change('org', { action: 'member:leave' })).toEqual({
    action: 'member:leave',
    memberId: 'self',
  });
  expect(() => members.change('org/other', { action: 'member:leave' })).toThrow();
});
