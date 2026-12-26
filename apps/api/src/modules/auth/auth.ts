import { drizzleAdapter } from '@better-auth/drizzle-adapter/relations-v2';
import { betterAuth, type BetterAuthOptions } from 'better-auth/minimal';
import type { Database } from '../../database/index.ts';
import * as schema from './schema.ts';

interface CreateAuthOptions {
  baseURL: string;
  secret: string;
  socialProviders?: BetterAuthOptions['socialProviders'];
}

export function createAuth(db: Database, options: CreateAuthOptions) {
  return betterAuth({
    ...options,
    database: drizzleAdapter(db, { provider: 'pg', schema, usePlural: true, transaction: true }),
    advanced: { database: { joins: true } },
  });
}
