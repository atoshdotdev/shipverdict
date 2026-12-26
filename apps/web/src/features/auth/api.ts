import { authProvidersResponseSchema } from '@shipverdict/contracts';
import { apiClient } from '@/lib/api-client';
import { authClient } from '@/lib/auth-client';

export async function fetchSession(signal?: AbortSignal) {
  const { data, error } = await authClient.getSession({ fetchOptions: { signal } });

  if (error) throw new Error('Unable to check your session');

  return data;
}

export function fetchAuthProviders(signal: AbortSignal) {
  return apiClient.get('auth/providers', { signal }).json(authProvidersResponseSchema);
}
