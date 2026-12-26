import { z } from 'zod/v4';

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const checkHealth = {
  method: 'GET',
  path: '/health',
  response: { 200: healthResponseSchema },
} as const;

export const checkReadiness = {
  method: 'GET',
  path: '/ready',
  response: {
    200: healthResponseSchema,
    503: z.object({ status: z.literal('unavailable') }),
  },
} as const;
