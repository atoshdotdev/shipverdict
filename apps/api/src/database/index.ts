import { drizzle } from 'drizzle-orm/postgres';
import fp from 'fastify-plugin';
import { authRelations } from '../modules/auth/schema.ts';

export function createDatabase(url: string) {
  return drizzle({
    connection: {
      url,
      connectTimeout: 3000,
      acquireTimeoutMillis: 3000,
      reconnect: { acquireTimeoutMs: 3000 },
    },
    relations: authRelations,
  });
}

export type Database = ReturnType<typeof createDatabase>;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

declare module 'fastify' {
  interface FastifyInstance {
    db: Database;
  }
}

export const databasePlugin = fp(
  async (app) => {
    const db = createDatabase(app.config.DATABASE_URL);

    app.decorate('db', db);
    app.addHook('onClose', () => db.$client.end());
  },
  { name: 'database', dependencies: ['@fastify/env'] },
);
