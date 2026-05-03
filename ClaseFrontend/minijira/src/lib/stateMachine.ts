import { TicketState } from '../types/ticket.types';

/** Transiciones válidas según la máquina de estados del PRD */
export const VALID_TRANSITIONS: Record<TicketState, TicketState[]> = {
  'Por Hacer':   ['En Progreso'],
  'En Progreso': ['Por Hacer', 'Review'],
  'Review':      ['Bloqueado', 'Listo'],
  'Bloqueado':   ['En Progreso'],
  'Listo':       [],
};

export function getValidTransitions(current: TicketState): TicketState[] {
  return VALID_TRANSITIONS[current] ?? [];
}

export function isValidTransition(from: TicketState, to: TicketState): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Columnas Kanban visibles (Bloqueado se muestra solo en lista/detalle) */
export const KANBAN_COLUMNS: TicketState[] = [
  'Por Hacer',
  'En Progreso',
  'Review',
  'Listo',
];
