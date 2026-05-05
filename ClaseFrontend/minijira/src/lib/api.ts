/**
 * api.ts — Capa de acceso a la API real (contrato v1)
 */
import axiosInstance from '../api/axiosInstance';
import type { User } from '../types/user.types';
import type { SavedFilter, FilterConfig } from '../types/filter.types';

// ── Tipos alineados al contrato ──────────────────────────────────────────────

export type TicketState  = 'Por Hacer' | 'En Progreso' | 'Review' | 'Bloqueado' | 'Listo';
export type Priority     = 'Low' | 'Medium' | 'High' | 'Urgent';
export type Label        = 'Bug' | 'Feature' | 'Improvement' | 'Documentation';
export type UserRole     = 'normal' | 'admin';
export type ErrorCode    =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'UNPROCESSABLE'
  | 'INTERNAL_ERROR';

export interface ApiTicket {
  id:           string;
  title:        string;
  description:  string | null;
  state:        TicketState;
  priority:     Priority;
  label:        Label;
  version:      number;
  creatorId:    string;
  archivedAt:   number | null;
  createdAt:    number;
  updatedAt:    number;
}

export interface ApiError {
  error: {
    code:     ErrorCode;
    message:  string;
    details?: Array<{ field?: string; message: string }>;
  };
}

export interface TicketFilters {
  state?:    TicketState;
  priority?: Priority;
  label?:    Label;
  search?:   string;
}

export interface CreateTicketPayload {
  title:        string;
  description?: string;
  priority:     Priority;
  label:        Label;
  state?:       TicketState;
}

export interface UpdateTicketPayload {
  title:        string;
  description?: string;
  priority:     Priority;
  label:        Label;
  version:      number;
}

// ── Tickets ──────────────────────────────────────────────────────────────────

export async function fetchTickets(filters: TicketFilters = {}): Promise<ApiTicket[]> {
  const params = new URLSearchParams();
  if (filters.state)    params.set('state',    filters.state);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.label)    params.set('label',    filters.label);
  if (filters.search)   params.set('search',   encodeURIComponent(filters.search));
  const query = params.toString();
  const { data } = await axiosInstance.get<ApiTicket[]>(query ? `/tickets?${query}` : '/tickets');
  return data;
}

export async function getTicket(id: string): Promise<ApiTicket> {
  const { data } = await axiosInstance.get<ApiTicket>(`/tickets/${id}`);
  return data;
}

export async function createTicket(payload: CreateTicketPayload): Promise<ApiTicket> {
  const { data } = await axiosInstance.post<ApiTicket>('/tickets', payload);
  return data;
}

export async function updateTicket(id: string, payload: UpdateTicketPayload): Promise<ApiTicket> {
  const { data } = await axiosInstance.put<ApiTicket>(`/tickets/${id}`, payload);
  return data;
}

export async function transitionTicketState(id: string, state: TicketState): Promise<ApiTicket> {
  const { data } = await axiosInstance.patch<ApiTicket>(`/tickets/${id}/state`, { state });
  return data;
}

export async function archiveTicket(id: string): Promise<ApiTicket> {
  const { data } = await axiosInstance.patch<ApiTicket>(`/tickets/${id}/archive`);
  return data;
}

export async function restoreTicket(id: string): Promise<ApiTicket> {
  const { data } = await axiosInstance.patch<ApiTicket>(`/tickets/${id}/restore`);
  return data;
}

// ── Users ─────────────────────────────────────────────────────────────────────

export async function getUsers(): Promise<User[]> {
  const { data } = await axiosInstance.get<User[]>('/users');
  return data;
}

// ── Filters ───────────────────────────────────────────────────────────────────

export async function listFilters(): Promise<SavedFilter[]> {
  const { data } = await axiosInstance.get<SavedFilter[]>('/filters');
  return data;
}

export async function saveFilter(name: string, filterConfig: FilterConfig): Promise<SavedFilter> {
  const { data } = await axiosInstance.post<SavedFilter>('/filters', { name, filterConfig });
  return data;
}

export async function deleteFilter(id: string): Promise<void> {
  await axiosInstance.delete(`/filters/${id}`);
}
