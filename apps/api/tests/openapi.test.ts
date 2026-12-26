import { expect, test } from 'vite-plus/test';
import { startApp } from './helpers/start-app.ts';

test('OpenAPI exposes the public paths and readiness failure response', async () => {
  const app = await startApp();
  const response = await app.inject('/docs/json');
  expect(response.statusCode).toBe(200);
  const { openapi, paths } = response.json();
  expect(openapi).toBe('3.2.1');

  expect(paths?.['/api/auth/providers']?.get?.responses).toHaveProperty('200');
  expect(paths?.['/api/health']?.get?.responses).toHaveProperty('200');
  expect(paths?.['/api/ready']?.get?.responses).toHaveProperty('503');
});
