import type { TestProject } from 'vite-plus/test/node';
import { startPostgres } from './postgres.ts';

declare module 'vite-plus/test' {
  interface ProvidedContext {
    databaseUrl: string;
  }
}

export default async function setup(project: TestProject) {
  const postgres = await startPostgres();
  project.provide('databaseUrl', postgres.getConnectionUri());
  return async () => {
    await postgres.stop();
  };
}
