import { startTransition } from 'react';
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import type { DragEndEvent, Announcements, Active, Over } from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { toast } from 'sonner';
import { useTicketsStore } from '../../store/tickets.store';
import { useAuthStore } from '../../store/auth.store';
import { KANBAN_COLUMNS, isValidTransition } from '../../lib/stateMachine';
import type { TicketState } from '../../types/ticket.types';
import { useKanbanOptimistic } from '../../hooks/useKanbanOptimistic';
import { KanbanColumn } from './KanbanColumn';
import { EmptyState } from '../shared/EmptyState';
import { useNavigate } from 'react-router-dom';

/**
 * KanbanBoard — orquestador del tablero.
 *
 * Responsabilidades:
 *  1. Proveer DndContext con sensores multi-dispositivo
 *  2. Announcements de accesibilidad en español (ARIA live region)
 *  3. handleDragEnd: validar permiso → validar transición → transitionState()
 *  4. Renderizar las 4 columnas definidas en KANBAN_COLUMNS
 */
export function KanbanBoard() {
  const tickets         = useTicketsStore((s) => s.tickets);
  const transitionState = useTicketsStore((s) => s.transitionState);
  const loading         = useTicketsStore((s) => s.loading);
  const user            = useAuthStore((s) => s.user);
  const navigate        = useNavigate();

  const { optimisticTickets, applyOptimisticMove } = useKanbanOptimistic(tickets);

  /**
   * MouseSensor: activa drag tras mover 8px — evita clicks accidentales.
   * TouchSensor: requiere mantener 250ms antes de activar drag, con 5px de
   *   tolerancia — permite scrollear con swipe sin disparar drag.
   * KeyboardSensor: flechas + space/enter para accesibilidad.
   */
  const sensors = useSensors(
    useSensor(MouseSensor,    { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor,    { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const announcements: Announcements = {
    onDragStart({ active }: { active: Active }) {
      const t = tickets.find((t) => t.id === String(active.id));
      return t ? `Tomando ticket "${t.title}"` : 'Tomando elemento';
    },
    onDragOver({ active, over }: { active: Active; over: Over | null }) {
      const t = tickets.find((t) => t.id === String(active.id));
      return over
        ? `Moviendo "${t?.title ?? active.id}" sobre columna ${over.id}`
        : undefined;
    },
    onDragEnd({ active, over }: { active: Active; over: Over | null }) {
      const t = tickets.find((t) => t.id === String(active.id));
      return over
        ? `"${t?.title ?? active.id}" soltado en columna ${over.id}`
        : `"${t?.title ?? active.id}" cancelado`;
    },
    onDragCancel({ active }: { active: Active }) {
      const t = tickets.find((t) => t.id === String(active.id));
      return `Drag cancelado para "${t?.title ?? active.id}"`;
    },
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const ticketId = String(active.id);
    const newState = over.id as TicketState;
    // Leer del store confirmado para validar, no del estado optimista
    const ticket   = tickets.find((t) => t.id === ticketId);
    if (!ticket) return;

    // Verificar permiso: solo admin o creador pueden mover el ticket
    if (user?.role !== 'admin' && ticket.creatorId !== user?.id) {
      toast.error('No tienes permiso para mover este ticket');
      return;
    }

    // Verificar transición válida según la máquina de estados
    if (!isValidTransition(ticket.state, newState)) {
      toast.error(`No se puede pasar de "${ticket.state}" a "${newState}"`);
      return;
    }

    /**
     * startTransition marca esta función como una transición de baja prioridad.
     * useOptimistic revierte `optimisticTickets` al estado base del store
     * automáticamente cuando la transición termina sin haber actualizado dicho
     * estado base — es decir, cuando transitionState() lanza un error.
     */
    startTransition(async () => {
      // 1. Mover la tarjeta visualmente de forma instantánea
      applyOptimisticMove(ticketId, newState);

      // 2. Confirmar contra el backend; si falla, el rollback es automático
      try {
        await transitionState(ticketId, { version: ticket.version, newState });
        toast.success(`Ticket movido a "${newState}"`);
      } catch (err: unknown) {
        const status = (err as any)?.response?.status;
        if (status === 409) {
          toast.error('Conflicto: el ticket fue modificado por otra persona. Recarga la página.');
        } else {
          toast.error('Error al cambiar el estado del ticket — cambio revertido');
        }
        // No hace falta revertir manualmente: useOptimistic lo hace al finalizar
        // la startTransition sin que el store haya sido actualizado.
      }
    });
  };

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
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragEnd={handleDragEnd}
      accessibility={{ announcements }}
    >
      {/* Fondo Nivel 0 — bg-brand-background, gap-5 entre columnas, px-10 margen ext. */}
      <div className="flex gap-5 p-10 h-full overflow-x-auto bg-brand-background">
        {KANBAN_COLUMNS.map((state) => (
          <KanbanColumn
            key={state}
            state={state}
            tickets={optimisticTickets.filter((t) => t.state === state && !t.archived)}
          />
        ))}
      </div>
    </DndContext>
  );
}
