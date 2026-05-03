import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Card, Title, Text, Badge } from '@tremor/react';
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

  if (loading) return <div className="flex items-center justify-center h-64"><div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" /></div>;
  if (!ticket) return <div className="p-6"><Text>Ticket no encontrado.</Text></div>;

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
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      {conflict && <ConflictAlert onReload={load} />}

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <StateBadge state={ticket.state} />
            <PriorityBadge priority={ticket.priority} />
            {ticket.archived && <Badge color="gray">Archivado</Badge>}
            {ticket.tags.map((tag) => <Badge key={tag} color="slate">{tag}</Badge>)}
          </div>
          <h1 className="text-xl font-semibold text-gray-900 break-words">{ticket.title}</h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {editable && !ticket.archived && (
            <Button size="xs" variant="secondary" onClick={() => setEditing((v) => !v)}>
              {editing ? 'Cancelar' : 'Editar'}
            </Button>
          )}
          {archivable && !ticket.archived && (
            <Button size="xs" variant="secondary" color="rose" onClick={handleArchive}>
              Archivar
            </Button>
          )}
          {archivable && ticket.archived && (
            <Button size="xs" variant="secondary" onClick={handleUnarchive}>
              Desarchivar
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-4">
          {editing ? (
            <TicketEditForm
              ticket={ticket}
              onSaved={(updated) => { setTicket(updated); setEditing(false); }}
              onConflict={() => setConflict(true)}
            />
          ) : (
            <Card>
              <Title className="text-sm font-medium text-gray-500 mb-2">Descripción</Title>
              {ticket.description
                ? <div className="prose prose-sm max-w-none text-gray-800">{ticket.description}</div>
                : <Text className="text-gray-400 italic">Sin descripción.</Text>}
            </Card>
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
          <Card>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-gray-500 font-medium">Creador</dt>
                <dd className="text-gray-800">{ticket.creatorName}</dd>
              </div>
              <div>
                <dt className="text-gray-500 font-medium">Asignado a</dt>
                <dd className="text-gray-800">{ticket.assignedToName ?? '—'}</dd>
              </div>
              {ticket.estimatedHours !== null && (
                <div>
                  <dt className="text-gray-500 font-medium">Horas estimadas</dt>
                  <dd className="text-gray-800">{ticket.estimatedHours}h</dd>
                </div>
              )}
              {ticket.actualHours !== null && (
                <div>
                  <dt className="text-gray-500 font-medium">Horas reales</dt>
                  <dd className="text-gray-800">{ticket.actualHours}h</dd>
                </div>
              )}
              <div>
                <dt className="text-gray-500 font-medium">Versión</dt>
                <dd className="text-gray-800">v{ticket.version}</dd>
              </div>
              <div>
                <dt className="text-gray-500 font-medium">Creado</dt>
                <dd className="text-gray-800" title={formatDateTime(ticket.createdAt)}>{timeAgo(ticket.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-gray-500 font-medium">Actualizado</dt>
                <dd className="text-gray-800" title={formatDateTime(ticket.updatedAt)}>{timeAgo(ticket.updatedAt)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
