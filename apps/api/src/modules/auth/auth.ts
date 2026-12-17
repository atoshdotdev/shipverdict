import { drizzleAdapter } from '@better-auth/drizzle-adapter/relations-v2';
import { betterAuth } from 'better-auth/minimal';
import type { Database } from '../../database/index.ts';
import * as schema from './schema.ts';

export function createAuth(db: Database, options: { baseURL: string; secret: string }) {
  return betterAuth({
    ...options,
    database: drizzleAdapter(db, { provider: 'pg', schema, usePlural: true, transaction: true }),
    advanced: { database: { joins: true } },
  });
}
