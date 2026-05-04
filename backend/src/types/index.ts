import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import type { users, tickets, savedFilters } from '../db/schema';

export type UserRole = 'normal' | 'admin';
export type TicketState = 'Por Hacer' | 'En Progreso' | 'Review' | 'Bloqueado' | 'Listo';
export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type Label = 'Bug' | 'Feature' | 'Improvement' | 'Documentation';

export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;
export type Ticket = InferSelectModel<typeof tickets>;
export type NewTicket = InferInsertModel<typeof tickets>;
export type SavedFilter = InferSelectModel<typeof savedFilters>;
export type NewSavedFilter = InferInsertModel<typeof savedFilters>;

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  exp: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
