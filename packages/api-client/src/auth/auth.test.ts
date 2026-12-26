import ky, { SchemaValidationError } from 'ky';
import { expect, test } from 'vite-plus/test';
import { createApiClient } from '../index.ts';

test.each(['https://example.test/api', 'https://example.test/api/'])(
  'listProviders respects the app prefix %s and request hooks',
  async (prefix) => {
    const http = ky.create({
      prefix,
      hooks: {
        beforeRequest: [
          ({ request }) => {
            request.headers.set('X-Client', 'web');
          },
        ],
      },
      fetch: async (request) => {
        expect(request).toMatchObject({
          method: 'GET',
          url: 'https://example.test/api/auth/providers',
        });
        expect(new Request(request).headers.get('X-Client')).toBe('web');
        return Response.json({ providers: ['google'] });
      },
    });

    expect(await createApiClient(http).auth.listProviders()).toEqual({ providers: ['google'] });
  },
);

test('listProviders rejects providers outside the shared contract', async () => {
  const http = ky.create({
    prefix: 'https://example.test/api',
    fetch: async () => Response.json({ providers: ['unknown'] }),
  });

  await expect(createApiClient(http).auth.listProviders()).rejects.toBeInstanceOf(
    SchemaValidationError,
  );
});

test('listProviders forwards cancellation', async () => {
  const http = ky.create({
    prefix: 'https://example.test/api',
    fetch: async () => Response.json({ providers: [] }),
  });

  const signal = AbortSignal.abort();
  await expect(createApiClient(http).auth.listProviders({ signal })).rejects.toBe(signal.reason);
});

test('listProviders preserves cancellation from the configured Ky instance', async () => {
  const signal = AbortSignal.abort();
  const http = ky.create({
    prefix: 'https://example.test/api',
    signal,
    fetch: async () => Response.json({ providers: [] }),
  });

  await expect(createApiClient(http).auth.listProviders()).rejects.toBe(signal.reason);
});
