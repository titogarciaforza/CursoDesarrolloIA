import { create } from 'zustand';
import { Ticket, CreateTicketPayload, UpdateTicketPayload, TransitionStatePayload } from '../types/ticket.types';
import { FilterConfig } from '../types/filter.types';
import { ticketsApi } from '../api/tickets.api';

interface TicketsState {
  tickets: Ticket[];
  total: number;
  page: number;
  loading: boolean;
  activeFilter: FilterConfig;
  setFilter: (filter: FilterConfig) => void;
  fetchTickets: () => Promise<void>;
  loadMore: () => Promise<void>;
  createTicket: (payload: CreateTicketPayload) => Promise<Ticket>;
  updateTicket: (id: number, payload: UpdateTicketPayload) => Promise<Ticket>;
  transitionState: (id: number, payload: TransitionStatePayload) => Promise<Ticket>;
  archiveTicket: (id: number, reason?: string) => Promise<void>;
  unarchiveTicket: (id: number) => Promise<void>;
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
      const { data, total } = await ticketsApi.list(get().activeFilter, 1);
      set({ tickets: data, total, page: 1 });
    } finally {
      set({ loading: false });
    }
  },

  loadMore: async () => {
    const { tickets, total, page, activeFilter, loading } = get();
    if (loading || tickets.length >= total) return;
    set({ loading: true });
    try {
      const nextPage = page + 1;
      const { data } = await ticketsApi.list(activeFilter, nextPage);
      set({ tickets: [...tickets, ...data], page: nextPage });
    } finally {
      set({ loading: false });
    }
  },

  createTicket: async (payload) => {
    const ticket = await ticketsApi.create(payload);
    set((s) => ({ tickets: [ticket, ...s.tickets], total: s.total + 1 }));
    return ticket;
  },

  updateTicket: async (id, payload) => {
    const updated = await ticketsApi.update(id, payload);
    set((s) => ({
      tickets: s.tickets.map((t) => (t.id === id ? updated : t)),
    }));
    return updated;
  },

  transitionState: async (id, payload) => {
    const updated = await ticketsApi.transition(id, payload);
    set((s) => ({
      tickets: s.tickets.map((t) => (t.id === id ? updated : t)),
    }));
    return updated;
  },

  archiveTicket: async (id, reason) => {
    await ticketsApi.archive(id, reason);
    set((s) => ({ tickets: s.tickets.filter((t) => t.id !== id), total: s.total - 1 }));
  },

  unarchiveTicket: async (id) => {
    await ticketsApi.unarchive(id);
    get().fetchTickets();
  },
}));
