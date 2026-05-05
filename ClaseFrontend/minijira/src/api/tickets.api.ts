import axiosInstance from './axiosInstance';
import { Ticket, CreateTicketPayload, UpdateTicketPayload, TransitionStatePayload } from '../types/ticket.types';
import { FilterConfig } from '../types/filter.types';

export interface TicketListResponse {
  data:  Ticket[];
  total: number;
  page:  number;
  limit: number;
}

function buildParams(filter: FilterConfig, page: number, limit = 20) {
  const params: Record<string, unknown> = { page, limit };
  if (filter.states?.length)     params.state      = filter.states.join(',');
  if (filter.priorities?.length) params.priority   = filter.priorities.join(',');
  if (filter.tags?.length)       params.tags        = filter.tags.join(',');
  if (filter.assignedTo?.length) params.assignedTo  = filter.assignedTo.join(',');
  if (filter.creator?.length)    params.creator     = filter.creator.join(',');
  if (filter.searchText)         params.q           = filter.searchText;
  if (filter.dateRange)          params.from = filter.dateRange.from, params.to = filter.dateRange.to;
  if (filter.archived)           params.archived    = true;
  return params;
}

export const ticketsApi = {
  list: (filter: FilterConfig, page: number) =>
    axiosInstance.get<TicketListResponse>('/tickets', { params: buildParams(filter, page) }).then((r) => r.data),

  get: (id: string) =>
    axiosInstance.get<Ticket>(`/tickets/${id}`).then((r) => r.data),

  create: (payload: CreateTicketPayload) =>
    axiosInstance.post<Ticket>('/tickets', payload).then((r) => r.data),

  update: (id: string, payload: UpdateTicketPayload) =>
    axiosInstance.patch<Ticket>(`/tickets/${id}`, payload).then((r) => r.data),

  transition: (id: string, payload: TransitionStatePayload) =>
    axiosInstance.patch<Ticket>(`/tickets/${id}/state`, payload).then((r) => r.data),

  archive: (id: string, reason?: string) =>
    axiosInstance.patch<Ticket>(`/tickets/${id}/archive`, { reason }).then((r) => r.data),

  unarchive: (id: string) =>
    axiosInstance.patch<Ticket>(`/tickets/${id}/restore`).then((r) => r.data),
};
