import { z } from 'zod';

const STATES = ['Por Hacer', 'En Progreso', 'Review', 'Bloqueado', 'Listo'] as const;
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;
const LABELS = ['Bug', 'Feature', 'Improvement', 'Documentation'] as const;

export const createTicketSchema = z.object({
  title: z.string().min(1, 'Title is required').max(120, 'Max 120 characters'),
  description: z.string().max(5000).optional(),
  priority: z.enum(PRIORITIES),
  label: z.enum(LABELS),
  state: z.enum(STATES).optional(),
});

export const updateTicketSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(5000).optional(),
  priority: z.enum(PRIORITIES),
  label: z.enum(LABELS),
  version: z.number().int().positive(),
});

export const transitionStateSchema = z.object({
  state: z.enum(STATES),
});

/** Query-param validation for GET /api/v1/tickets */
export const listTicketsQuerySchema = z.object({
  state:    z.enum(STATES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  label:    z.enum(LABELS).optional(),
  /** Full-text search on title + description. Capped to 200 chars to prevent abuse. */
  search:   z.string().max(200, 'Search term too long').optional(),
});

export type CreateTicketInput    = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput    = z.infer<typeof updateTicketSchema>;
export type TransitionStateInput = z.infer<typeof transitionStateSchema>;
export type ListTicketsQuery     = z.infer<typeof listTicketsQuerySchema>;
