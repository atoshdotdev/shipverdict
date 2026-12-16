import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema.ts';

export function createAuth(db: NodePgDatabase, options: { baseURL: string; secret: string }) {
  return betterAuth({
    ...options,
    database: drizzleAdapter(db, { provider: 'pg', schema, transaction: true }),
  });
}
