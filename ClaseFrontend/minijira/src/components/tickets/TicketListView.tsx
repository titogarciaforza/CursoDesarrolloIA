import { useNavigate } from 'react-router-dom';
import { Table, TableHead, TableHeaderCell, TableBody, TableRow, TableCell, Badge } from '@tremor/react';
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
    <div className="p-4">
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
                className="cursor-pointer hover:bg-gray-50"
                onClick={() => navigate(`/tickets/${ticket.id}`)}
              >
                <TableCell>
                  <span className="font-medium text-gray-800 line-clamp-1">{ticket.title}</span>
                  {ticket.archived && <Badge color="gray" className="ml-2">Archivado</Badge>}
                  {ticket.state === 'Bloqueado' && <Badge color="rose" className="ml-2">Bloqueado</Badge>}
                </TableCell>
                <TableCell><StateBadge state={ticket.state} /></TableCell>
                <TableCell><PriorityBadge priority={ticket.priority} /></TableCell>
                <TableCell>
                  <div className="flex gap-1 flex-wrap">
                    {ticket.tags.map((t) => <Badge key={t} color="slate">{t}</Badge>)}
                  </div>
                </TableCell>
                <TableCell className="text-gray-600">{ticket.assignedToName ?? '—'}</TableCell>
                <TableCell className="text-gray-400 text-sm">{timeAgo(ticket.updatedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </InfiniteList>
    </div>
  );
}
