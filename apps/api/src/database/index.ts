import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FastifyInstance } from 'fastify';

declare module 'fastify' {
  interface FastifyInstance {
    db: NodePgDatabase;
  }
}

export function registerDatabase(app: FastifyInstance) {
  const db = drizzle({
    connection: { connectionString: app.config.DATABASE_URL, connectionTimeoutMillis: 3000 },
  });

  db.$client.on('error', (error) => {
    app.log.error({ err: error }, 'Idle PostgreSQL connection failed');
  });

  app.decorate('db', db);
  app.addHook('onClose', async () => {
    await db.$client.end();
  });
}
