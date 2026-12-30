import { expect, test } from 'vite-plus/test';
import { startApp } from './helpers/start-app.ts';

test('unexpected route failures stay private and subsequent requests succeed', async () => {
  const app = await startApp({
    async routes(api) {
      api.get('/sync', () => {
        throw new Error('private details');
      });
      api.get('/async', async () => {
        throw new Error('private details');
      });
    },
  });

  for (const path of ['/sync', '/async']) {
    const response = await app.inject(path);
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Internal Server Error',
    });
  }

  expect((await app.inject('/api/health')).statusCode).toBe(200);
});

test('malformed JSON keeps the Fastify client error', async () => {
  const app = await startApp({
    async routes(api) {
      api.post('/json', async () => ({}));
    },
  });

  const response = await app.inject({
    method: 'POST',
    url: '/json',
    headers: { 'content-type': 'application/json' },
    payload: '{',
  });

  expect(response.statusCode).toBe(400);
  expect(response.json().code).toBe('FST_ERR_CTP_INVALID_JSON_BODY');
});

test('a preset 400 status cannot expose an unexpected error message', async () => {
  const app = await startApp({
    async routes(api) {
      api.get('/preset', (_request, reply) => {
        reply.code(400);
        throw new Error('private database details');
      });
    },
  });

  const response = await app.inject('/preset');
  expect(response.statusCode).toBe(500);
  expect(response.body).not.toContain('private database details');
  expect(response.json().message).toBe('Internal Server Error');
});

test('an invalid statusCode falls back to a valid status', async () => {
  const app = await startApp({
    async routes(api) {
      api.get('/invalid', () => {
        throw Object.assign(new Error('Invalid input'), { statusCode: 700, status: 422 });
      });
    },
  });

  const response = await app.inject('/invalid');
  expect(response.statusCode).toBe(422);
  expect(response.json().message).toBe('Invalid input');
});

test.each([
  { statusCode: '500', status: 422 },
  { statusCode: 422, status: 500 },
])(
  'conflicting status fields cannot expose a server error ($statusCode, $status)',
  async (fields) => {
    const app = await startApp({
      async routes(api) {
        api.get('/conflict', () => {
          throw Object.assign(new Error('private details'), fields);
        });
      },
    });

    const response = await app.inject('/conflict');
    expect(response.statusCode).toBe(500);
    expect(response.json().message).toBe('Internal Server Error');
  },
);

test('request error logs omit sensitive headers', async () => {
  const logs: string[] = [];
  const app = await startApp({
    logs,
    async routes(api) {
      api.get('/failure', () => {
        throw Object.assign(new Error('upstream failure'), {
          headers: {
            authorization: 'private-token',
            cookie: 'private-cookie',
            'set-cookie': 'private-session',
          },
        });
      });
    },
  });

  await app.inject('/failure');
  expect(logs.join('')).toContain('upstream failure');
  expect(logs.join('')).not.toContain('private-');
});

test('unknown routes omit query parameters from logs and responses', async () => {
  const logs: string[] = [];
  const app = await startApp({ logs });

  const response = await app.inject('/missing?token=private-token');
  expect(response.statusCode).toBe(404);
  expect(logs.join('')).toContain('/missing');
  expect(logs.join('')).not.toContain('private-token');
  expect(response.body).not.toContain('private-token');
});
