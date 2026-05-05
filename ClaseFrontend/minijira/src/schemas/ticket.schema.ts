import { z } from 'zod';

export const ticketSchema = z.object({
  title: z
    .string()
    .min(1, 'El título es obligatorio')
    .max(120, 'Máximo 120 caracteres'),
  description: z
    .string()
    .min(1, 'La descripción es obligatoria')
    .max(5000, 'Máximo 5000 caracteres'),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
  tags: z
    .array(z.enum(['Bug', 'Feature', 'Improvement', 'Documentation']))
    .min(1, 'Selecciona al menos una etiqueta'),
  assignedTo:     z.string().nullable(),
  estimatedHours: z.number().positive('Debe ser positivo').nullable(),
  actualHours:    z.number().positive('Debe ser positivo').nullable(),
});

export type TicketFormValues = z.infer<typeof ticketSchema>;
