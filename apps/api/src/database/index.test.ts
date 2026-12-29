import { expect, test, vi } from 'vite-plus/test';
import { startApp } from '../../tests/helpers/start-app.ts';

test('the database plugin closes its pool when the app closes', async () => {
  const app = await startApp();
  using end = vi.spyOn(app.db.$client, 'end');
  expect(app.hasPlugin('database')).toBe(true);
  expect(end).not.toHaveBeenCalled();

  await app.close();
  expect(end).toHaveBeenCalledOnce();
});
