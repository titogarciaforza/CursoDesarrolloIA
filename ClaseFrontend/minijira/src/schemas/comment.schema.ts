import { z } from 'zod';

export const commentSchema = z.object({
  content: z
    .string()
    .min(1, 'El comentario no puede estar vacío')
    .max(10000, 'Máximo 10000 caracteres'),
});

export type CommentFormValues = z.infer<typeof commentSchema>;
