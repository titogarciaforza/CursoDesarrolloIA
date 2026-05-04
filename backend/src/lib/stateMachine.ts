import type { TicketState } from '../types';

export const TRANSITIONS: Record<TicketState, TicketState[]> = {
  'Por Hacer':   ['En Progreso'],
  'En Progreso': ['Por Hacer', 'Review'],
  'Review':      ['En Progreso', 'Bloqueado', 'Listo'],
  'Bloqueado':   ['En Progreso'],
  'Listo':       [], // terminal — no transitions out
};

export function isValidTransition(from: TicketState, to: TicketState): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}
