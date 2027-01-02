import { onTestFinished } from 'vite-plus/test';
import { createTestApp, type TestOptions } from './create-test-app.ts';

export async function startApp(options?: TestOptions) {
  const app = createTestApp(options);
  onTestFinished(() => app.close());
  await app.ready();
  return app;
}
