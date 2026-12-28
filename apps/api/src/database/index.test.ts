import { Pool } from 'drizzle-orm/postgres';
import { expect, test, vi } from 'vite-plus/test';
import { startApp } from '../../tests/helpers/start-app.ts';

test('the database plugin closes its pool when the app closes', async () => {
  using end = vi.spyOn(Pool.prototype, 'end');
  const app = await startApp();
  expect(app.hasPlugin('database')).toBe(true);
  expect(end).not.toHaveBeenCalled();

  await app.close();
  expect(end).toHaveBeenCalledOnce();
});
