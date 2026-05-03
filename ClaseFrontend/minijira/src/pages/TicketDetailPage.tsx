import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ticketsApi } from '../api/tickets.api';
import { Ticket } from '../types/ticket.types';
import { useAuthStore } from '../store/auth.store';
import { useTicketsStore } from '../store/tickets.store';
import { canEditTicket, canArchiveTicket, canChangeState } from '../lib/permissions';
import { StateBadge, PriorityBadge } from '../components/shared/Badges';
import { ConflictAlert } from '../components/shared/ConflictAlert';
import { CommentsSection } from '../components/comments/CommentsSection';
import { StateTransitionPanel } from '../components/tickets/StateTransitionPanel';
import { TicketEditForm } from '../components/tickets/TicketEditForm';
import { formatDateTime, timeAgo } from '../lib/dateUtils';

export default function TicketDetailPage() {
  const { id }           = useParams<{ id: string }>();
  const ticketId         = Number(id);
  const navigate         = useNavigate();
  const user             = useAuthStore((s) => s.user);
  const archiveTicket    = useTicketsStore((s) => s.archiveTicket);
  const unarchiveTicket  = useTicketsStore((s) => s.unarchiveTicket);

  const [ticket, setTicket]         = useState<Ticket | null>(null);
  const [loading, setLoading]       = useState(true);
  const [editing, setEditing]       = useState(false);
  const [conflict, setConflict]     = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const t = await ticketsApi.get(ticketId);
      setTicket(t);
      setConflict(false);
    } catch {
      toast.error('No se pudo cargar el ticket');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [ticketId]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
    </div>
  );

  if (!ticket) return (
    <div className="p-6">
      <p className="text-brand-on-surface-variant">Ticket no encontrado.</p>
    </div>
  );

  const editable  = user && canEditTicket(user, ticket);
  const archivable = user && canArchiveTicket(user);
  const canTransit = user && canChangeState(user, ticket);

  const handleArchive = async () => {
    if (!window.confirm('¿Archivar este ticket?')) return;
    try {
      await archiveTicket(ticket.id);
      toast.success('Ticket archivado');
      navigate('/tickets');
    } catch { toast.error('Error al archivar'); }
  };

  const handleUnarchive = async () => {
    try {
      await unarchiveTicket(ticket.id);
      toast.success('Ticket desarchivado');
      load();
    } catch { toast.error('Error al desarchivar'); }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      {conflict && <ConflictAlert onReload={load} />}

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <StateBadge state={ticket.state} />
            <PriorityBadge priority={ticket.priority} />
            {ticket.archived && (
              <span className="text-[10px] font-bold uppercase tracking-[0.05em] bg-brand-surface-container-high text-brand-on-surface-variant px-2.5 py-0.5 rounded-full">
                Archivado
              </span>
            )}
            {ticket.tags.map((tag) => (
              <span key={tag} className="text-[10px] font-medium bg-brand-surface-container text-brand-on-surface-variant px-2 py-0.5 rounded-full">
                {tag}
              </span>
            ))}
          </div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-brand-on-surface break-words">
            {ticket.title}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {editable && !ticket.archived && (
            <button
              onClick={() => setEditing((v) => !v)}
              className="px-3 py-1.5 text-sm font-medium text-brand-primary hover:bg-brand-primary-container/50 rounded-xl transition-colors"
            >
              {editing ? 'Cancelar' : 'Editar'}
            </button>
          )}
          {archivable && !ticket.archived && (
            <button
              onClick={handleArchive}
              className="px-3 py-1.5 text-sm font-medium text-brand-error hover:bg-brand-error-container/30 rounded-xl transition-colors"
            >
              Archivar
            </button>
          )}
          {archivable && ticket.archived && (
            <button
              onClick={handleUnarchive}
              className="px-3 py-1.5 text-sm font-medium text-brand-primary hover:bg-brand-primary-container/50 rounded-xl transition-colors"
            >
              Desarchivar
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-5">
          {editing ? (
            <TicketEditForm
              ticket={ticket}
              onSaved={(updated) => { setTicket(updated); setEditing(false); }}
              onConflict={() => setConflict(true)}
            />
          ) : (
            <div className="bg-brand-surface-container-lowest rounded-2xl p-6 shadow-air">
              <p className="text-[10px] font-bold uppercase tracking-[0.07em] text-brand-on-surface-variant mb-3">
                Descripción
              </p>
              {ticket.description
                ? <div className="prose prose-sm max-w-none text-brand-on-surface leading-relaxed">{ticket.description}</div>
                : <p className="text-sm text-brand-outline italic">Sin descripción.</p>}
            </div>
          )}

          {canTransit && !ticket.archived && (
            <StateTransitionPanel
              ticket={ticket}
              onTransitioned={(updated) => setTicket(updated)}
              onConflict={() => setConflict(true)}
            />
          )}

          <CommentsSection ticketId={ticket.id} />
        </div>

        {/* Metadata sidebar */}
        <div className="space-y-4">
          <div className="bg-brand-surface-container-lowest rounded-2xl p-5 shadow-air">
            <dl className="space-y-4 text-sm">
              {[
                { label: 'Creador',          value: ticket.creatorName },
                { label: 'Asignado a',       value: ticket.assignedToName ?? '—' },
                ticket.estimatedHours !== null && { label: 'Horas estimadas', value: `${ticket.estimatedHours}h` },
                ticket.actualHours !== null   && { label: 'Horas reales',     value: `${ticket.actualHours}h` },
                { label: 'Versión',          value: `v${ticket.version}` },
                { label: 'Creado',           value: timeAgo(ticket.createdAt),   title: formatDateTime(ticket.createdAt) },
                { label: 'Actualizado',      value: timeAgo(ticket.updatedAt),   title: formatDateTime(ticket.updatedAt) },
              ].filter(Boolean).map((item: any) => (
                <div key={item.label}>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.07em] text-brand-on-surface-variant mb-0.5">
                    {item.label}
                  </dt>
                  <dd className="text-brand-on-surface font-medium" title={item.title}>
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
