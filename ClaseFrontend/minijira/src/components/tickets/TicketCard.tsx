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

// Franja izquierda de 3px — tokens brand + excepciones permitidas (Medium/High)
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
        // Elevación 2: fondo blanco, borde outline-variant, sombra sutil
        'bg-brand-surface-container-lowest rounded-[10px] p-4 shadow-elevation-2',
        'border border-brand-outline-variant border-l-[3px]',
        'cursor-grab active:cursor-grabbing select-none',
        PRIORITY_BORDER[ticket.priority],
        isDragging && 'opacity-50 ring-2 ring-brand-primary',
      )}
    >
      {/* listeners en el área de contenido para que el click a /tickets/:id funcione */}
      <div {...listeners} onClick={() => navigate(`/tickets/${ticket.id}`)} className="space-y-2">

        {/* Título — body-base semi-bold, 2 líneas máx */}
        <p className="text-sm font-medium text-brand-on-surface line-clamp-2 leading-snug">
          {ticket.title}
        </p>

        {/* Badge de prioridad + tags (máx 2) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <PriorityBadge priority={ticket.priority} />
          {ticket.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="text-xs bg-brand-surface-container text-brand-on-surface-variant px-1.5 py-0.5 rounded"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Footer: timestamp + avatar del asignado */}
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-brand-on-surface-variant">
            {timeAgo(ticket.updatedAt)}
          </span>

          {ticket.assignedToName && (
            <span className="w-5 h-5 rounded-full bg-brand-surface-container-high text-brand-on-surface text-xs font-bold flex items-center justify-center shrink-0">
              {ticket.assignedToName[0].toUpperCase()}
            </span>
          )}
        </div>

      </div>
    </div>
  );
}
