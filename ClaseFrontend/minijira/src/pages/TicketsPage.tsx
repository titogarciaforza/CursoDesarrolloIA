import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTicketsStore } from '../store/tickets.store';
import { useUiStore } from '../store/ui.store';
import { KanbanBoard } from '../components/tickets/KanbanBoard';
import { TicketListView } from '../components/tickets/TicketListView';
import { FilterSidebar } from '../components/filters/FilterSidebar';

export default function TicketsPage() {
  const fetchTickets = useTicketsStore((s) => s.fetchTickets);
  const activeView   = useUiStore((s) => s.activeView);
  const navigate     = useNavigate();

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  return (
    <div className="flex h-screen overflow-hidden">
      <FilterSidebar />

      <div className="flex-1 flex flex-col overflow-hidden bg-brand-background">

        {/* Toolbar — Interaction Layer, no border, air shadow defines boundary */}
        <div className="flex items-center justify-between px-8 py-4 bg-brand-surface-container-lowest shadow-air shrink-0">
          <h1 className="text-lg font-semibold tracking-[-0.02em] text-brand-on-surface">
            Tickets
          </h1>

          <div className="flex items-center gap-3">
            {/* View toggle — bg shift, no border */}
            <div className="flex bg-brand-surface-container rounded-xl p-0.5 gap-0.5 text-sm">
              <button
                onClick={() => useUiStore.getState().setView('kanban')}
                className={`px-3 py-1.5 rounded-lg transition-all text-sm font-medium ${
                  activeView === 'kanban'
                    ? 'bg-brand-surface-container-lowest text-brand-on-surface shadow-air'
                    : 'text-brand-on-surface-variant hover:text-brand-on-surface'
                }`}
              >
                Kanban
              </button>
              <button
                onClick={() => useUiStore.getState().setView('list')}
                className={`px-3 py-1.5 rounded-lg transition-all text-sm font-medium ${
                  activeView === 'list'
                    ? 'bg-brand-surface-container-lowest text-brand-on-surface shadow-air'
                    : 'text-brand-on-surface-variant hover:text-brand-on-surface'
                }`}
              >
                Lista
              </button>
            </div>

            {/* Primary CTA — gradient "milled premium" */}
            <button
              onClick={() => navigate('/tickets/new')}
              className="px-4 py-2 text-sm font-semibold bg-primary-gradient text-white rounded-xl shadow-elevation-2 hover:opacity-90 active:scale-[0.97] transition-all"
            >
              + Nuevo Ticket
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {activeView === 'kanban' ? <KanbanBoard /> : <TicketListView />}
        </div>
      </div>
    </div>
  );
}
