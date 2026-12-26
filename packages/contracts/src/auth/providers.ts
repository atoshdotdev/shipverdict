import { z } from 'zod/v4';

export const authProvidersResponseSchema = z.object({
  providers: z.array(z.enum(['google'])),
});

export type AuthProvidersResponse = z.infer<typeof authProvidersResponseSchema>;
export type AuthProvider = AuthProvidersResponse['providers'][number];

export const listAuthProviders = {
  method: 'GET',
  path: '/auth/providers',
  response: { 200: authProvidersResponseSchema },
} as const;
