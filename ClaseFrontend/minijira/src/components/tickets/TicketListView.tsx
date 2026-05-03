import { useNavigate } from 'react-router-dom';
import { Table, TableHead, TableHeaderCell, TableBody, TableRow, TableCell } from '@tremor/react';
import { useTicketsStore } from '../../store/tickets.store';
import { StateBadge, PriorityBadge } from '../shared/Badges';
import { InfiniteList } from '../shared/InfiniteList';
import { EmptyState } from '../shared/EmptyState';
import { timeAgo } from '../../lib/dateUtils';

export function TicketListView() {
  const tickets   = useTicketsStore((s) => s.tickets);
  const total     = useTicketsStore((s) => s.total);
  const loading   = useTicketsStore((s) => s.loading);
  const loadMore  = useTicketsStore((s) => s.loadMore);
  const navigate  = useNavigate();

  if (!loading && tickets.length === 0) {
    return (
      <EmptyState
        title="No hay tickets"
        description="Crea el primer ticket para comenzar."
        actionLabel="Nuevo Ticket"
        onAction={() => navigate('/tickets/new')}
      />
    );
  }

  return (
    <div className="p-6">
      <InfiniteList onLoadMore={loadMore} hasMore={tickets.length < total} loading={loading}>
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Título</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Prioridad</TableHeaderCell>
              <TableHeaderCell>Etiquetas</TableHeaderCell>
              <TableHeaderCell>Asignado a</TableHeaderCell>
              <TableHeaderCell>Actualizado</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tickets.map((ticket) => (
              <TableRow
                key={ticket.id}
                className="cursor-pointer hover:bg-brand-surface-container-low transition-colors"
                onClick={() => navigate(`/tickets/${ticket.id}`)}
              >
                <TableCell>
                  <span className="font-medium text-brand-on-surface line-clamp-1">{ticket.title}</span>
                  {ticket.archived && (
                    <span className="ml-2 text-[10px] font-bold uppercase tracking-[0.05em] bg-brand-surface-container-high text-brand-on-surface-variant px-2 py-0.5 rounded-full">
                      Archivado
                    </span>
                  )}
                  {ticket.state === 'Bloqueado' && (
                    <span className="ml-2 text-[10px] font-bold uppercase tracking-[0.05em] bg-brand-error-container text-brand-on-error-container px-2 py-0.5 rounded-full">
                      Bloqueado
                    </span>
                  )}
                </TableCell>
                <TableCell><StateBadge state={ticket.state} /></TableCell>
                <TableCell><PriorityBadge priority={ticket.priority} /></TableCell>
                <TableCell>
                  <div className="flex gap-1 flex-wrap">
                    {ticket.tags.map((t) => (
                      <span key={t} className="text-[10px] font-medium bg-brand-surface-container text-brand-on-surface-variant px-2 py-0.5 rounded-full">
                        {t}
                      </span>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-brand-on-surface-variant">{ticket.assignedToName ?? '—'}</TableCell>
                <TableCell className="text-brand-outline text-sm">{timeAgo(ticket.updatedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </InfiniteList>
    </div>
  );
}
