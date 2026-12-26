import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import fastifyEnv from '@fastify/env';
import Fastify from 'fastify';
import { expect, test } from 'vite-plus/test';
import { configSchema } from '../src/config/index.ts';
import { getSocialProviders } from '../src/modules/auth/providers.ts';

async function providers(env: Record<string, string | undefined>) {
  const app = Fastify();
  try {
    await app.register(fastifyEnv, {
      schema: configSchema,
      env: false,
      data: {
        DATABASE_URL: 'postgresql://localhost/test',
        BETTER_AUTH_URL: 'http://localhost',
        BETTER_AUTH_SECRET: 'a'.repeat(32),
        ...env,
      },
    });
    return getSocialProviders(app.config);
  } finally {
    await app.close();
  }
}

const credentials = { GOOGLE_CLIENT_ID: 'client', GOOGLE_CLIENT_SECRET: 'secret' };

test('credentials alone do not enable Google', async () => {
  expect(await providers(credentials)).toEqual({});
});

test('disabled Google skips the secret file', async () => {
  expect(
    await providers({ GOOGLE_ENABLED: 'false', GOOGLE_CLIENT_SECRET_FILE: '/missing' }),
  ).toEqual({});
});

test('enabled Google registers the configured credentials', async () => {
  expect(await providers({ ...credentials, GOOGLE_ENABLED: 'true' })).toEqual({
    google: { clientId: 'client', clientSecret: 'secret' },
  });
});

test.each([
  { GOOGLE_CLIENT_ID: 'client' },
  { GOOGLE_CLIENT_SECRET: 'secret' },
  { ...credentials, GOOGLE_CLIENT_SECRET: ' ' },
])('enabled Google rejects incomplete credentials %j', async (env) => {
  await expect(providers({ ...env, GOOGLE_ENABLED: 'true' })).rejects.toThrow(
    'GOOGLE_ENABLED=true requires',
  );
});

test('the mounted secret takes precedence over the environment value', async ({
  onTestFinished,
}) => {
  const dir = mkdtempSync(join(tmpdir(), 'shipverdict-'));
  onTestFinished(() => rmSync(dir, { recursive: true }));
  const file = join(dir, 'secret');
  writeFileSync(file, 'mounted\n');
  expect(
    await providers({ ...credentials, GOOGLE_ENABLED: 'true', GOOGLE_CLIENT_SECRET_FILE: file }),
  ).toEqual({
    google: { clientId: 'client', clientSecret: 'mounted' },
  });
});
