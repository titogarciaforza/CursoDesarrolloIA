import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useNavigate } from 'react-router-dom';
import type { Ticket, TicketPriority } from '../../types/ticket.types';
import { PriorityBadge } from '../shared/Badges';
import { timeAgo } from '../../lib/dateUtils';
import { cn } from '../../lib/cn';

interface TicketCardProps {
  ticket: Ticket;
}

// 3px left accent stripe — priority indicator
const PRIORITY_BORDER: Record<TicketPriority, string> = {
  Low:    'border-l-brand-outline',
  Medium: 'border-l-blue-400',
  High:   'border-l-orange-400',
  Urgent: 'border-l-brand-error',
};

export function TicketCard({ ticket }: TicketCardProps) {
  const navigate = useNavigate();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: ticket.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      className={cn(
        // Interaction Layer — white card on gray column (white-on-gray natural lift)
        'bg-brand-surface-container-lowest rounded-2xl p-4',
        // Ghost border (accessibility) + Air Shadow (elevation through tone)
        'shadow-ghost-border shadow-air',
        'border-l-[3px]',
        'cursor-grab active:cursor-grabbing select-none',
        'transition-all duration-150',
        PRIORITY_BORDER[ticket.priority],
        isDragging && 'opacity-40 scale-[0.97] shadow-elevation-3',
      )}
    >
      <div {...listeners} onClick={() => navigate(`/tickets/${ticket.id}`)} className="space-y-2.5">

        {/* Ticket ID — label-sm all-caps (metadata rhythm contrast) */}
        <span className="block text-[10px] font-bold uppercase tracking-[0.06em] text-brand-on-surface-variant">
          TICKET-{ticket.id}
        </span>

        {/* Title */}
        <p className="text-sm font-medium text-brand-on-surface line-clamp-2 leading-snug">
          {ticket.title}
        </p>

        {/* Priority + tags */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <PriorityBadge priority={ticket.priority} />
          {ticket.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="text-[10px] bg-brand-surface-container text-brand-on-surface-variant px-2 py-0.5 rounded-full font-medium"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Footer: timestamp + assignee avatar */}
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-[11px] text-brand-on-surface-variant">
            {timeAgo(ticket.updatedAt)}
          </span>
          {ticket.assignedToName && (
            <div className="w-6 h-6 rounded-full bg-primary-gradient text-white text-[10px] font-bold flex items-center justify-center shrink-0">
              {ticket.assignedToName[0].toUpperCase()}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
