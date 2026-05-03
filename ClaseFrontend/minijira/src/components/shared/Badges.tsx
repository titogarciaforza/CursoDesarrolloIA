import type { TicketState, TicketPriority } from '../../types/ticket.types';

// Vibrant status chips — "Lucid Efficiency" spec
const STATE_CLASSES: Record<TicketState, string> = {
  'Por Hacer':   'bg-brand-surface-container-high text-brand-on-surface-variant',
  'En Progreso': 'bg-brand-primary-container text-brand-on-primary-fixed',
  'Review':      'bg-amber-100 text-amber-800',
  'Bloqueado':   'bg-brand-error-container text-brand-on-error-container',
  'Listo':       'bg-brand-tertiary-container text-brand-on-tertiary-fixed',
};

// Priority — Medium/High use the only allowed Tailwind exceptions (CLAUDE.md §1)
const PRIORITY_CLASSES: Record<TicketPriority, string> = {
  Low:    'bg-brand-secondary-container text-brand-on-secondary-fixed',
  Medium: 'bg-blue-50 text-blue-700',
  High:   'bg-orange-50 text-orange-700',
  Urgent: 'bg-brand-error-container text-brand-on-error-container',
};

export function StateBadge({ state }: { state: TicketState }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${STATE_CLASSES[state]}`}
    >
      {state}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] ${PRIORITY_CLASSES[priority]}`}
    >
      {priority}
    </span>
  );
}
