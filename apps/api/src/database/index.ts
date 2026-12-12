import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FastifyInstance } from 'fastify';

declare module 'fastify' {
  interface FastifyInstance {
    db: NodePgDatabase;
  }
}

export function registerDatabase(app: FastifyInstance) {
  const db = drizzle(app.config.DATABASE_URL);

  app.decorate('db', db);
  app.addHook('onClose', async () => {
    await db.$client.end();
  });
}
