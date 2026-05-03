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
      {/* Filter sidebar */}
      <FilterSidebar />

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-brand-outline-variant bg-brand-surface-container-lowest shrink-0">
          <h1 className="text-xl font-semibold text-brand-on-surface tracking-tight">Tickets</h1>
          <div className="flex items-center gap-2">
            {/* View toggle */}
            <div className="flex border border-brand-outline-variant rounded-lg overflow-hidden text-sm">
              <button
                onClick={() => useUiStore.getState().setView('kanban')}
                className={`px-3 py-1.5 transition-colors ${
                  activeView === 'kanban'
                    ? 'bg-brand-surface-container text-brand-on-surface font-medium'
                    : 'text-brand-on-surface-variant hover:bg-brand-surface-container-low'
                }`}
              >
                Kanban
              </button>
              <button
                onClick={() => useUiStore.getState().setView('list')}
                className={`px-3 py-1.5 border-l border-brand-outline-variant transition-colors ${
                  activeView === 'list'
                    ? 'bg-brand-surface-container text-brand-on-surface font-medium'
                    : 'text-brand-on-surface-variant hover:bg-brand-surface-container-low'
                }`}
              >
                Lista
              </button>
            </div>
            {/* Primary action */}
            <button
              onClick={() => navigate('/tickets/new')}
              className="px-3 py-1.5 text-sm font-medium bg-brand-primary text-brand-on-primary rounded-lg hover:bg-brand-primary-container transition-colors"
            >
              + Nuevo Ticket
            </button>
          </div>
        </div>

        {/* Board / List */}
        <div className="flex-1 overflow-auto">
          {activeView === 'kanban' ? <KanbanBoard /> : <TicketListView />}
        </div>
      </div>
    </div>
  );
}
