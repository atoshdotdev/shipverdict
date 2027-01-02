import { expect, test } from 'vite-plus/test';
import { startApp } from './helpers/start-app.ts';

test('OpenAPI exposes the public paths and readiness failure response', async () => {
  const app = await startApp();
  const response = await app.inject('/docs/json');
  expect(response.statusCode).toBe(200);
  const { openapi, paths } = response.json();
  expect(openapi).toBe('3.2.1');

  expect(paths?.['/api/auth/providers']?.get?.responses).toHaveProperty('200');
  expect(paths?.['/api/organizations']?.post?.responses).toHaveProperty('201');
  expect(paths?.['/api/organizations']?.get?.responses).toHaveProperty('401');
  expect(paths?.['/api/organizations/{id}']?.patch?.responses).toHaveProperty('409');
  expect(paths?.['/api/organizations/by-slug/{slug}']?.get?.responses).toHaveProperty('404');
  expect(paths?.['/api/organizations/active']?.put?.responses).toHaveProperty('200');
  expect(paths?.['/api/organizations/{organizationId}/members']?.get?.responses).toHaveProperty(
    '200',
  );
  expect(
    paths?.['/api/organizations/{organizationId}/members/actions']?.post?.responses,
  ).toHaveProperty('409');
  const audit = paths?.['/api/organizations/{organizationId}/audit-events'];
  expect(audit?.get?.responses).toMatchObject({ 200: {}, 400: {}, 401: {}, 403: {}, 404: {} });
  expect(audit?.post).toBeUndefined();
  const invitations = paths?.['/api/organizations/{organizationId}/invitations'];
  expect(invitations?.get?.responses).toHaveProperty('200');
  expect(invitations?.post?.responses).toHaveProperty('201');
  for (const action of ['resend', 'revoke']) {
    expect(
      paths?.[`/api/organizations/{organizationId}/invitations/${action}`]?.post?.responses,
    ).toHaveProperty('200');
  }
  for (const action of ['preview', 'accept', 'decline']) {
    expect(paths?.[`/api/invitations/${action}`]?.post?.responses).toHaveProperty('200');
  }
  expect(paths?.['/api/health']?.get?.responses).toHaveProperty('200');
  expect(paths?.['/api/ready']?.get?.responses).toHaveProperty('503');
});
