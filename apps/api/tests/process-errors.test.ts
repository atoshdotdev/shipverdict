import { spawnSync } from 'node:child_process';
import { expect, test } from 'vite-plus/test';

test.each([
  ['uncaughtException', "setImmediate(() => { throw new Error('background failure') })"],
  ['unhandledRejection', "Promise.reject(new Error('background failure'))"],
])('logs %s and lets Node exit with a failure', { timeout: 20000 }, (origin, script) => {
  const child = spawnSync(
    process.execPath,
    [
      '--conditions=shipverdict-source',
      '--import',
      './src/server.ts',
      '--eval',
      `if (process.exitCode) throw new Error('API startup failed'); ${script}`,
    ],
    {
      cwd: new URL('../', import.meta.url),
      encoding: 'utf8',
      timeout: 15000,
      killSignal: 'SIGKILL',
      env: {
        PORT: '0',
        DATABASE_URL: 'postgresql://localhost/test',
        BETTER_AUTH_URL: 'http://localhost',
        BETTER_AUTH_SECRET: crypto.randomUUID(),
        LOG_LEVEL: 'fatal',
      },
    },
  );

  expect(child.error).toBeUndefined();
  expect(child.status, child.stderr).toBe(1);
  expect(child.stderr).toContain('Error: background failure');
  expect(JSON.parse(child.stdout)).toMatchObject({
    level: 60,
    origin,
    err: { message: 'background failure' },
    msg: 'Unhandled process error',
  });
});
