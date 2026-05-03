export type TicketState =
  | 'Por Hacer'
  | 'En Progreso'
  | 'Review'
  | 'Bloqueado'
  | 'Listo';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TicketTag = 'Bug' | 'Feature' | 'Improvement' | 'Documentation';

export interface Ticket {
  id: number;
  title: string;
  description: string | null;
  state: TicketState;
  priority: TicketPriority;
  tags: TicketTag[];
  assignedTo: number | null;
  assignedToName: string | null;
  creator: number;
  creatorName: string;
  estimatedHours: number | null;
  actualHours: number | null;
  version: number;
  lastModifiedBy: number | null;
  createdAt: string;
  updatedAt: string;
  archived: boolean;
  archivedAt: string | null;
  archivedBy: number | null;
  archiveReason: string | null;
}

export interface CreateTicketPayload {
  title: string;
  description: string;
  priority: TicketPriority;
  tags: TicketTag[];
  assignedTo: number | null;
  estimatedHours: number | null;
}

export interface UpdateTicketPayload {
  version: number;
  title?: string;
  description?: string;
  priority?: TicketPriority;
  tags?: TicketTag[];
  assignedTo?: number | null;
  estimatedHours?: number | null;
  actualHours?: number | null;
}

export interface TransitionStatePayload {
  version: number;
  newState: TicketState;
}
