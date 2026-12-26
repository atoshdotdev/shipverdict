import { readFileSync } from 'node:fs';
import type { BetterAuthOptions } from 'better-auth/minimal';
import type { ApiConfig } from '../../config/index.ts';

export function getSocialProviders(config: ApiConfig) {
  const providers: NonNullable<BetterAuthOptions['socialProviders']> = {};

  if (config.GOOGLE_ENABLED) {
    const clientId = config.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = config.GOOGLE_CLIENT_SECRET_FILE
      ? readFileSync(config.GOOGLE_CLIENT_SECRET_FILE, 'utf8').trim()
      : config.GOOGLE_CLIENT_SECRET?.trim();

    if (!clientId || !clientSecret) {
      throw new Error(
        'GOOGLE_ENABLED=true requires both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET',
      );
    }

    providers.google = { clientId, clientSecret };
  }

  return providers;
}
