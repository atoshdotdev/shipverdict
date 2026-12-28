import { drizzle, type PostgresDatabase } from 'drizzle-orm/postgres';
import fp from 'fastify-plugin';
import { authRelations } from '../modules/auth/schema.ts';

export type Database = PostgresDatabase<typeof authRelations>;

declare module 'fastify' {
  interface FastifyInstance {
    db: Database;
  }
}

export const databasePlugin = fp(
  async (app) => {
    const db = drizzle({
      connection: {
        url: app.config.DATABASE_URL,
        connectTimeout: 3000,
        acquireTimeoutMillis: 3000,
        reconnect: false,
        plugins: [
          {
            name: 'log-disconnect',
            onDisconnect({ error }) {
              if (error) app.log.error({ err: error }, 'PostgreSQL connection failed');
            },
          },
        ],
      },
      relations: authRelations,
    });

    app.decorate('db', db);
    app.addHook('onClose', () => db.$client.end());
  },
  { name: 'database', dependencies: ['@fastify/env'] },
);
