import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FastifyInstance } from 'fastify';
import { authRelations } from '../modules/auth/schema.ts';

export type Database = NodePgDatabase<typeof authRelations>;

declare module 'fastify' {
  interface FastifyInstance {
    db: Database;
  }
}

export function registerDatabase(app: FastifyInstance) {
  const db = drizzle({
    connection: { connectionString: app.config.DATABASE_URL, connectionTimeoutMillis: 3000 },
    relations: authRelations,
  });

  db.$client.on('error', (error) => {
    app.log.error({ err: error }, 'Idle PostgreSQL connection failed');
  });

  app.decorate('db', db);
  app.addHook('onClose', async () => {
    await db.$client.end();
  });
}
