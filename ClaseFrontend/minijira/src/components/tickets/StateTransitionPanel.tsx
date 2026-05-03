import { toast } from 'sonner';
import { Button, Card } from '@tremor/react';
import { Ticket } from '../../types/ticket.types';
import { getValidTransitions } from '../../lib/stateMachine';
import { useTicketsStore } from '../../store/tickets.store';

interface StateTransitionPanelProps {
  ticket: Ticket;
  onTransitioned: (updated: Ticket) => void;
  onConflict: () => void;
}

export function StateTransitionPanel({ ticket, onTransitioned, onConflict }: StateTransitionPanelProps) {
  const transitionState = useTicketsStore((s) => s.transitionState);
  const validNext       = getValidTransitions(ticket.state);

  if (validNext.length === 0) return null;

  const handleTransition = async (newState: typeof validNext[number]) => {
    try {
      const updated = await transitionState(ticket.id, { version: ticket.version, newState });
      onTransitioned(updated);
      toast.success(`Estado cambiado a "${newState}"`);
    } catch (err: any) {
      if (err?.response?.status === 409) {
        onConflict();
      } else {
        toast.error('Error al cambiar estado');
      }
    }
  };

  return (
    <Card>
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        Cambiar estado
      </p>
      <div className="flex flex-wrap gap-2">
        {validNext.map((next) => (
          <Button key={next} size="xs" variant="secondary" onClick={() => handleTransition(next)}>
            → {next}
          </Button>
        ))}
      </div>
    </Card>
  );
}
