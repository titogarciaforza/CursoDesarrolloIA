import { z } from 'zod';

export const userParamSchema = z.object({
  id: z.string().uuid(),
});

export type UserParam = z.infer<typeof userParamSchema>;
