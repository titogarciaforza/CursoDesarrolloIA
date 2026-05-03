import type { TicketState, TicketPriority } from '../../types/ticket.types';
import { Badge } from '@tremor/react';

// StateBadge sigue usando Tremor Badge (colores semánticos de estado no tienen token brand)
const STATE_COLOR: Record<TicketState, string> = {
  'Por Hacer':   'slate',
  'En Progreso': 'blue',
  'Review':      'amber',
  'Bloqueado':   'rose',
  'Listo':       'emerald',
};

// Clases exactas por prioridad según CLAUDE.md §1 — únicos colores permitidos
const PRIORITY_CLASSES: Record<TicketPriority, string> = {
  Low:    'bg-brand-secondary-container text-brand-on-secondary-fixed',
  Medium: 'bg-blue-50 text-blue-700',
  High:   'bg-orange-50 text-orange-700',
  Urgent: 'bg-brand-error-container text-brand-on-error-container',
};

export function StateBadge({ state }: { state: TicketState }) {
  return (
    <Badge color={STATE_COLOR[state] as any}>
      {state}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest ${PRIORITY_CLASSES[priority]}`}
    >
      {priority}
    </span>
  );
}
