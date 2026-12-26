import { expect, test, vi } from 'vite-plus/test';
import { startApp } from '../../../tests/helpers/start-app.ts';

test('health and readiness report database availability', async () => {
  const app = await startApp();
  const execute = vi.spyOn(app.db, 'execute');
  execute.mockResolvedValueOnce({ command: 'SELECT', rowCount: 1, oid: 0, fields: [], rows: [] });
  execute.mockRejectedValueOnce(new Error('offline'));

  const health = await app.inject('/api/health');
  expect(health.statusCode).toBe(200);
  expect(health.json()).toEqual({ status: 'ok' });
  expect(execute).not.toHaveBeenCalled();

  const ready = await app.inject('/api/ready');
  expect(ready.statusCode).toBe(200);
  expect(ready.json()).toEqual({ status: 'ok' });

  const unavailable = await app.inject('/api/ready');
  expect(unavailable.statusCode).toBe(503);
  expect(unavailable.json()).toEqual({ status: 'unavailable' });
});
