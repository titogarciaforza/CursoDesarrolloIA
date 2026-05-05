import { create } from 'zustand';
import { Ticket, CreateTicketPayload, UpdateTicketPayload, TransitionStatePayload } from '../types/ticket.types';
import { FilterConfig } from '../types/filter.types';
import {
  fetchTickets as apiFetchTickets,
  getTicket as apiGetTicket,
  createTicket as apiCreateTicket,
  updateTicket as apiUpdateTicket,
  transitionTicketState,
  archiveTicket as apiArchiveTicket,
  restoreTicket as apiRestoreTicket,
  type ApiTicket,
  type Label,
  type Priority,
  type TicketState,
} from '../lib/api';

// ── Helpers ───────────────────────────────────────────────────────────────────

function apiToTicket(api: ApiTicket): Ticket {
  return {
    id:               api.id,
    title:            api.title,
    description:      api.description,
    state:            api.state,
    priority:         api.priority,
    label:            api.label,
    tags:             [api.label],
    creatorId:        api.creatorId,
    creatorName:      '',
    assignedTo:       null,
    assignedToName:   null,
    estimatedHours:   null,
    actualHours:      null,
    version:          api.version,
    lastModifiedBy:   null,
    createdAt:        new Date(api.createdAt).toISOString(),
    updatedAt:        new Date(api.updatedAt).toISOString(),
    archived:         api.archivedAt !== null,
    archivedAt:       api.archivedAt ? new Date(api.archivedAt).toISOString() : null,
    archivedBy:       null,
    archiveReason:    null,
  };
}

function toApiFilters(filter: FilterConfig) {
  return {
    state:    filter.states?.[0] as TicketState | undefined,
    priority: filter.priorities?.[0] as Priority | undefined,
    label:    filter.tags?.[0]       as Label | undefined,
    search:   filter.searchText,
  };
}

interface TicketsState {
  tickets: Ticket[];
  total: number;
  page: number;
  loading: boolean;
  activeFilter: FilterConfig;
  setFilter: (filter: FilterConfig) => void;
  fetchTickets: () => Promise<void>;
  loadMore: () => Promise<void>;
  getTicket: (id: string) => Promise<Ticket>;
  createTicket: (payload: CreateTicketPayload) => Promise<Ticket>;
  updateTicket: (id: string, payload: UpdateTicketPayload) => Promise<Ticket>;
  transitionState: (id: string, payload: TransitionStatePayload) => Promise<Ticket>;
  archiveTicket: (id: string, reason?: string) => Promise<void>;
  unarchiveTicket: (id: string) => Promise<void>;
}

export const useTicketsStore = create<TicketsState>((set, get) => ({
  tickets: [],
  total: 0,
  page: 1,
  loading: false,
  activeFilter: {},

  setFilter: (filter) => {
    set({ activeFilter: filter, tickets: [], page: 1 });
    get().fetchTickets();
  },

  fetchTickets: async () => {
    set({ loading: true });
    try {
      const apiTickets = await apiFetchTickets(toApiFilters(get().activeFilter));
      const tickets    = apiTickets.map(apiToTicket);
      set({ tickets, total: tickets.length, page: 1 });
    } finally {
      set({ loading: false });
    }
  },

  // loadMore is a no-op against the real API (no server-side pagination)
  loadMore: async () => {},

  getTicket: async (id) => {
    const api = await apiGetTicket(id);
    return apiToTicket(api);
  },

  createTicket: async (payload) => {
    const apiTicket = await apiCreateTicket({
      title:       payload.title,
      description: payload.description || undefined,
      priority:    payload.priority,
      label:       (payload.tags?.[0] ?? 'Feature') as Label,
    });
    const ticket = apiToTicket(apiTicket);
    set((s) => ({ tickets: [ticket, ...s.tickets], total: s.total + 1 }));
    return ticket;
  },

  updateTicket: async (id, payload) => {
    const existing = get().tickets.find((t) => t.id === id);
    const apiTicket = await apiUpdateTicket(id, {
      title:       payload.title,
      description: payload.description || undefined,
      priority:    payload.priority,
      label:       (payload.tags?.[0] ?? existing?.label ?? 'Feature') as Label,
      version:     payload.version ?? existing?.version ?? 1,
    });
    const updated = apiToTicket(apiTicket);
    set((s) => ({ tickets: s.tickets.map((t) => (t.id === id ? updated : t)) }));
    return updated;
  },

  transitionState: async (id, payload) => {
    const apiTicket = await transitionTicketState(id, payload.newState as TicketState);
    const updated   = apiToTicket(apiTicket);
    set((s) => ({ tickets: s.tickets.map((t) => (t.id === id ? updated : t)) }));
    return updated;
  },

  archiveTicket: async (id) => {
    await apiArchiveTicket(id);
    set((s) => ({ tickets: s.tickets.filter((t) => t.id !== id), total: s.total - 1 }));
  },

  unarchiveTicket: async (id) => {
    await apiRestoreTicket(id);
    get().fetchTickets();
  },
}));
