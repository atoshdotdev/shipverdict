import ky from 'ky';
import { expect, test } from 'vite-plus/test';
import { createApiClient } from '../index.ts';

test('audit history scopes the cursor, validates bounds and rejects invalid responses', async () => {
  const cursor = crypto.randomUUID();
  const { audit } = createApiClient(
    ky.create({
      prefix: 'https://example.test/api',
      fetch: async (input) => {
        const request = new Request(input);
        const url = new URL(request.url);
        expect(request.method).toBe('GET');
        expect(url.pathname).toBe('/api/organizations/org/audit-events');
        expect(url.searchParams.get('cursor')).toBe(cursor);
        return Response.json({
          events: url.searchParams.get('limit') === '1' ? [] : [{ action: 'invalid' }],
          nextCursor: null,
        });
      },
    }),
  );
  expect(await audit.list('org', { cursor, limit: 1 })).toEqual({ events: [], nextCursor: null });
  await expect(audit.list('org', { cursor })).rejects.toThrow();
  expect(() => audit.list('org/other')).toThrow();
  expect(() => audit.list('org', { limit: 101 })).toThrow();
  expect(() => audit.list('org', { cursor: 'bad' })).toThrow();
});
