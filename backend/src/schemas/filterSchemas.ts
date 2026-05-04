import { z } from 'zod';

const filterConfigSchema = z.object({
  state: z.string().optional(),
  priority: z.string().optional(),
  label: z.string().optional(),
  search: z.string().optional(),
});

export const createFilterSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  filterConfig: filterConfigSchema,
});

export const updateFilterSchema = z.object({
  name: z.string().min(1).optional(),
  filterConfig: filterConfigSchema.optional(),
});

export type FilterConfig = z.infer<typeof filterConfigSchema>;
export type CreateFilterInput = z.infer<typeof createFilterSchema>;
export type UpdateFilterInput = z.infer<typeof updateFilterSchema>;
