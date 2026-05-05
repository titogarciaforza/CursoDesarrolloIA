export type TicketState =
  | 'Por Hacer'
  | 'En Progreso'
  | 'Review'
  | 'Bloqueado'
  | 'Listo';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

/** Alias del contrato. `tags` se mantiene para compatibilidad con la UI existente. */
export type TicketTag = 'Bug' | 'Feature' | 'Improvement' | 'Documentation';
export type Label     = TicketTag;

export interface Ticket {
  id:               string;        // UUID
  title:            string;
  description:      string | null;
  state:            TicketState;
  priority:         TicketPriority;
  label:            Label;         // valor único del contrato
  tags:             TicketTag[];   // mantenido para UI (normalmente [label])
  creatorId:        string;        // UUID (era creator: number)
  creatorName:      string;
  assignedTo:       string | null;
  assignedToName:   string | null;
  estimatedHours:   number | null;
  actualHours:      number | null;
  version:          number;
  lastModifiedBy:   string | null;
  createdAt:        string;        // ISO string
  updatedAt:        string;        // ISO string
  archived:         boolean;
  archivedAt:       string | null;
  archivedBy:       string | null;
  archiveReason:    string | null;
}

export interface CreateTicketPayload {
  title:          string;
  description:    string;
  priority:       TicketPriority;
  tags:           TicketTag[];
  assignedTo:     string | null;
  estimatedHours: number | null;
}

export interface UpdateTicketPayload {
  version:        number;
  title?:         string;
  description?:   string;
  priority?:      TicketPriority;
  tags?:          TicketTag[];
  assignedTo?:    string | null;
  estimatedHours?: number | null;
  actualHours?:   number | null;
}

export interface TransitionStatePayload {
  version:  number;
  newState: TicketState;
}
