import { authClient } from '@/lib/auth-client';

export async function fetchSession(signal?: AbortSignal) {
  const { data, error } = await authClient.getSession({ fetchOptions: { signal } });

  if (error) throw new Error('Unable to check your session');

  return data;
}
