import { useOptimistic, useCallback } from 'react';
import type { Ticket, TicketState } from '../types/ticket.types';

interface OptimisticMove {
  ticketId: number;
  newState: TicketState;
}

/**
 * Encapsula useOptimistic de React 19 para el tablero Kanban.
 *
 * - `optimisticTickets`: vista especulativa del arreglo. Se actualiza
 *    de forma instantánea al llamar `applyOptimisticMove`, antes de que
 *    el backend confirme el cambio.
 * - `applyOptimisticMove`: mueve una tarjeta a `newState` en la vista local.
 *
 * El rollback es automático: cuando la startTransition en la que se llama
 * esta función termina sin que el estado base (Zustand) haya cambiado
 * (p. ej. la API falló), React descarta el valor optimista y `optimisticTickets`
 * vuelve al último valor confirmado del store.
 */
export function useKanbanOptimistic(tickets: Ticket[]) {
  const [optimisticTickets, addOptimistic] = useOptimistic(
    tickets,
    (current: Ticket[], { ticketId, newState }: OptimisticMove) =>
      current.map((t) => (t.id === ticketId ? { ...t, state: newState } : t)),
  );

  const applyOptimisticMove = useCallback(
    (ticketId: number, newState: TicketState) => {
      addOptimistic({ ticketId, newState });
    },
    [addOptimistic],
  );

  return { optimisticTickets, applyOptimisticMove };
}
