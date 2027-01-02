import { resolve } from 'node:path';
import { test as base, type Page } from '@playwright/test';
import { preview } from 'vite-plus';
import { createTestApp } from '../../apps/api/tests/helpers/create-test-app.ts';
import { startPostgres } from '../../apps/api/tests/helpers/postgres.ts';
import { signIn } from '../../apps/api/tests/helpers/sign-in.ts';

interface Site {
  origin: string;
  api: ReturnType<typeof createTestApp>;
}

interface Account {
  page: Page;
  email: string;
}

export const test = base.extend<
  { account: (width?: number) => Promise<Account> },
  { site: Site; databaseUrl: string }
>({
  databaseUrl: [
    // oxlint-disable-next-line no-empty-pattern -- Playwright requires destructuring even without dependencies.
    async ({}, use) => {
      const postgres = await startPostgres();
      try {
        await use(postgres.getConnectionUri());
      } finally {
        await postgres.stop();
      }
    },
    { scope: 'worker', timeout: 180_000 },
  ],

  site: [
    async ({ databaseUrl }, use) => {
      let api: Site['api'] | undefined;
      const web = await preview({
        configFile: false,
        root: resolve(import.meta.dirname, '../../apps/web'),
        preview: { host: '127.0.0.1', port: 0 },
        plugins: [
          {
            name: 'shipverdict-test-api',
            configurePreviewServer(server) {
              // Serve the web build and Fastify routes on the same origin for session cookies.
              server.middlewares.use((request, response, next) => {
                if (!request.url?.startsWith('/api/')) return next();
                if (!api) return next(new Error('Test API is starting'));
                api.routing(request, response);
              });
            },
          },
        ],
      });
      try {
        const origin = web.resolvedUrls?.local[0];
        if (!origin) throw new Error('Web preview did not start');
        api = createTestApp({ databaseUrl, origin });
        await api.ready();
        await use({ origin, api });
      } finally {
        await Promise.all([web.close(), api?.close()]);
      }
    },
    { scope: 'worker' },
  ],

  account: async ({ browser, site }, use) => {
    const pages: Page[] = [];
    await use(async (width = 1280) => {
      const id = crypto.randomUUID();
      const { cookie } = await signIn(site.api, id);
      const page = await browser.newPage({
        baseURL: site.origin,
        viewport: { width, height: 850 },
      });
      pages.push(page);
      const [name, value] = cookie.split('=');
      await page.context().addCookies([{ name, value, url: site.origin, httpOnly: true }]);
      return { page, email: id + '@example.test' };
    });
    await Promise.all(pages.map((page) => page.close()));
  },
});
