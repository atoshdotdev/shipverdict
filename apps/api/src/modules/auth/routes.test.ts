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

test.each([
  ['GET', 'list'],
  ['POST', 'create'],
  ['POST', 'invite-member'],
  ['POST', 'update-member-role'],
  ['POST', 'delete'],
] as const)('keeps Better Auth organization endpoints server-only: %s %s', async (method, path) => {
  const app = await startApp();

  const result = await app.inject({ method, url: `/api/auth/organization/${path}` });
  expect(result.statusCode).toBe(404);
});
