import { expect, test } from 'vite-plus/test';
import { startApp } from '../../../tests/helpers/start-app.ts';

test.each([true, false])('lists sign-in providers with Google enabled=%s', async (enabled) => {
  const app = await startApp({ googleEnabled: enabled });

  const result = await app.inject('/api/auth/providers');
  expect(result.statusCode).toBe(200);
  expect(result.headers['cache-control']).toBe('no-store');
  expect(result.json()).toEqual({ providers: enabled ? ['google'] : [] });
});

test('Better Auth still serves session requests under /api/auth', async () => {
  const app = await startApp();

  const result = await app.inject('/api/auth/get-session');
  expect(result.statusCode).toBe(200);
  expect(result.json()).toBeNull();
});
