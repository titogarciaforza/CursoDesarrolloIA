import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Ticket, TicketState } from '../../types/ticket.types';
import { TicketCard } from './TicketCard';
import { cn } from '../../lib/cn';

interface KanbanColumnProps {
  state: TicketState;
  tickets: Ticket[];
}

export function KanbanColumn({ state, tickets }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: state });

  return (
    <div className="flex flex-col w-[320px] shrink-0">

      {/* Header — label-sm all-caps + counter */}
      <div className="flex items-center justify-between mb-4 px-1">
        <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-brand-on-surface-variant">
          {state}
        </span>
        <span className="text-[11px] font-bold tabular-nums bg-brand-surface-container-high text-brand-on-surface-variant rounded-full px-2 py-0.5">
          {tickets.length}
        </span>
      </div>

      {/* Drop zone — NO border (no-line rule). Background shift defines the boundary. */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex-1 rounded-2xl p-3 space-y-2.5 min-h-[200px] transition-all duration-200',
          isOver
            ? 'bg-brand-primary-container/40 ring-2 ring-brand-primary/25 ring-dashed'
            : 'bg-brand-surface-container-low',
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
