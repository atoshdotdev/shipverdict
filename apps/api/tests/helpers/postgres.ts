import { resolve } from 'node:path';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { migrate } from 'drizzle-orm/postgres/migrator';
import { createDatabase } from '../../src/database/index.ts';

export async function startPostgres() {
  const container = await new PostgreSqlContainer('postgres:19.0')
    .withPassword(crypto.randomUUID())
    .start();
  try {
    const db = createDatabase(container.getConnectionUri());
    try {
      await migrate(db, { migrationsFolder: resolve(import.meta.dirname, '../../drizzle') });
    } finally {
      await db.$client.end();
    }
    return container;
  } catch (error) {
    await container.stop();
    throw error;
  }
}
