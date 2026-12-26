import { z } from 'zod/v4';

export const authProvidersResponseSchema = z.object({
  providers: z.array(z.enum(['google'])),
});

export type AuthProvider = z.infer<typeof authProvidersResponseSchema>['providers'][number];
