import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Ticket, TicketState } from '../../types/ticket.types';
import { TicketCard } from './TicketCard';
import { cn } from '../../lib/cn';

interface KanbanColumnProps {
  /** Estado que esta columna representa — acepta cualquier TicketState */
  state: TicketState;
  tickets: Ticket[];
}

export function KanbanColumn({ state, tickets }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: state });

  return (
    <div className="flex flex-col w-[320px] shrink-0">

      {/* Header — label-caps + badge numérico */}
      <div className="flex items-center justify-between mb-3 px-1">
        <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-brand-on-surface-variant">
          {state}
        </span>
        <span className="text-xs bg-brand-surface-container-highest text-brand-on-surface-variant rounded-full px-2 py-0.5 font-medium tabular-nums">
          {tickets.length}
        </span>
      </div>

      {/* Zona de drop — Elevación 1: borde outline-variant, fondo container-low */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex-1 rounded-xl p-2 space-y-2 min-h-[200px] transition-colors border',
          isOver
            ? 'bg-brand-surface-container border-brand-primary border-dashed'
            : 'bg-brand-surface-container-low border-brand-outline-variant',
        )}
      >
        <SortableContext items={tickets.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tickets.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))}
        </SortableContext>
      </div>

    </div>
  );
}
