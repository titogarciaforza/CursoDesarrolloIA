/**
 * setupMocks.ts — Intercepta axios con datos en memoria cuando VITE_MOCK=true.
 */
import MockAdapter from 'axios-mock-adapter';
import axiosInstance from '../api/axiosInstance';
import {
  MOCK_USERS, MOCK_ADMIN, MOCK_TOKEN,
  MOCK_TICKETS, MOCK_COMMENTS,
  MOCK_METRICS, MOCK_SAVED_FILTERS,
} from './data';
import type { Ticket } from '../types/ticket.types';
import type { Comment } from '../types/comment.types';
import type { SavedFilter } from '../types/filter.types';

export function setupMocks() {
  const mock = new MockAdapter(axiosInstance, { delayResponse: 300 });

  let tickets: Ticket[]           = structuredClone(MOCK_TICKETS);
  let comments                    = structuredClone(MOCK_COMMENTS) as Record<string, Comment[]>;
  let savedFilters: SavedFilter[] = structuredClone(MOCK_SAVED_FILTERS);
  let users                       = structuredClone(MOCK_USERS);
  let commentIdSeq = 100;
  let ticketIdSeq  = 100;
  let filterIdSeq  = 100;

  // ── Auth ──────────────────────────────────────────────────────────────────
  mock.onPost('/auth/login').reply(200, { token: MOCK_TOKEN, user: MOCK_ADMIN });
  mock.onGet('/auth/me').reply(200, MOCK_ADMIN);

  // ── Tickets ───────────────────────────────────────────────────────────────
  mock.onGet('/tickets').reply((config) => {
    let result = tickets.filter((t) => !t.archived);
    const p = config.params as Record<string, string> | undefined;
    if (p?.state)    result = result.filter((t) => t.state === p.state);
    if (p?.priority) result = result.filter((t) => t.priority === p.priority);
    if (p?.search)   result = result.filter((t) => t.title.toLowerCase().includes(p.search.toLowerCase()));
    const page  = Number(p?.page  ?? 1);
    const limit = Number(p?.limit ?? 20);
    const start = (page - 1) * limit;
    return [200, { data: result.slice(start, start + limit), total: result.length, page }];
  });

  mock.onGet(/\/tickets\/[\w-]+$/).reply((config) => {
    const id = config.url!.split('/').pop()!;
    const ticket = tickets.find((t) => t.id === id);
    return ticket ? [200, ticket] : [404, { message: 'Ticket no encontrado' }];
  });

  mock.onPost('/tickets').reply((config) => {
    const body = JSON.parse(config.data as string);
    const newTicket: Ticket = {
      ...body,
      id: String(++ticketIdSeq),
      state: 'Por Hacer' as const,
      creatorId: '1',
      creatorName: 'Ana García',
      assignedToName: users.find((u) => u.id === body.assignedTo)?.name ?? null,
      actualHours: 0,
      version: 1,
      lastModifiedBy: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      archived: false,
      archivedAt: null,
      archivedBy: null,
      archiveReason: null,
    };
    tickets.unshift(newTicket);
    return [201, newTicket];
  });

  mock.onPut(/\/tickets\/[\w-]+$/).reply((config) => {
    const id  = config.url!.split('/').pop()!;
    const body = JSON.parse(config.data as string);
    const idx = tickets.findIndex((t) => t.id === id);
    if (idx === -1) return [404, { message: 'Ticket no encontrado' }];
    tickets[idx] = { ...tickets[idx], ...body, version: tickets[idx].version + 1, updatedAt: new Date().toISOString() };
    return [200, tickets[idx]];
  });

  mock.onPost(/\/tickets\/[\w-]+\/transition/).reply((config) => {
    // Simula backend lento (1 500 ms) para que el efecto optimista sea visible
    // antes de la confirmación. Un 10% de las veces falla para demostrar rollback.
    return new Promise((resolve) => {
      setTimeout(() => {
        const id   = config.url!.replace('/transition', '').split('/').pop()!;
        const body = JSON.parse(config.data as string) as { newState: Ticket['state'] };
        const idx  = tickets.findIndex((t) => t.id === id);
        if (idx === -1) { resolve([404, {}]); return; }

        if (Math.random() < 0.1) {
          resolve([500, { message: 'Error del servidor simulado — rollback automático' }]);
          return;
        }

        tickets[idx] = {
          ...tickets[idx],
          state: body.newState,
          version: tickets[idx].version + 1,
          updatedAt: new Date().toISOString(),
        };
        resolve([200, tickets[idx]]);
      }, 1500);
    });
  });

  mock.onPost(/\/tickets\/[\w-]+\/archive/).reply((config) => {
    const id  = config.url!.replace('/archive', '').split('/').pop()!;
    const idx = tickets.findIndex((t) => t.id === id);
    if (idx === -1) return [404, {}];
    tickets[idx] = { ...tickets[idx], archived: true, archivedAt: new Date().toISOString(), archivedBy: '1' };
    return [200, tickets[idx]];
  });

  mock.onPost(/\/tickets\/[\w-]+\/unarchive/).reply((config) => {
    const id  = config.url!.replace('/unarchive', '').split('/').pop()!;
    const idx = tickets.findIndex((t) => t.id === id);
    if (idx === -1) return [404, {}];
    tickets[idx] = { ...tickets[idx], archived: false, archivedAt: null, archivedBy: null };
    return [200, tickets[idx]];
  });

  // ── Comentarios ───────────────────────────────────────────────────────────
  mock.onGet(/\/tickets\/[\w-]+\/comments/).reply((config) => {
    const id = config.url!.split('/')[2];
    return [200, comments[id] ?? []];
  });

  mock.onPost(/\/tickets\/[\w-]+\/comments/).reply((config) => {
    const id   = config.url!.split('/')[2];
    const body = JSON.parse(config.data as string);
    const newComment: Comment = {
      id: String(++commentIdSeq),
      ticketId: id,
      author: '1',
      authorName: 'Ana García',
      content: body.content as string,
      mentions: [],
      createdAt: new Date().toISOString(),
    };
    comments[id] = [...(comments[id] ?? []), newComment];
    return [201, newComment];
  });

  // ── Usuarios ──────────────────────────────────────────────────────────────
  mock.onGet('/users').reply(200, users);

  mock.onPost(/\/users\/[\w-]+\/activate/).reply((config) => {
    const id  = config.url!.replace('/activate', '').split('/').pop()!;
    const idx = users.findIndex((u) => u.id === id);
    if (idx !== -1) users[idx] = { ...users[idx], active: true };
    return [200, users[idx]];
  });

  mock.onPost(/\/users\/[\w-]+\/deactivate/).reply((config) => {
    const id  = config.url!.replace('/deactivate', '').split('/').pop()!;
    const idx = users.findIndex((u) => u.id === id);
    if (idx !== -1) users[idx] = { ...users[idx], active: false };
    return [200, users[idx]];
  });

  mock.onPost(/\/users\/[\w-]+\/reset-password/).reply(200, { message: 'Email enviado' });

  // ── Filtros guardados ─────────────────────────────────────────────────────
  mock.onGet('/filters').reply(200, savedFilters);

  mock.onPost('/filters').reply((config) => {
    const body = JSON.parse(config.data as string);
    const newFilter: SavedFilter = {
      id: String(++filterIdSeq),
      userId: '1',
      name: body.name as string,
      filterConfig: body.filterConfig,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    savedFilters.push(newFilter);
    return [201, newFilter];
  });

  mock.onDelete(/\/filters\/[\w-]+/).reply((config) => {
    const id = config.url!.split('/').pop()!;
    savedFilters = savedFilters.filter((f) => f.id !== id);
    return [204, null];
  });

  // ── Dashboard ─────────────────────────────────────────────────────────────
  mock.onGet('/dashboard/metrics').reply(200, MOCK_METRICS);

  // Fallback
  mock.onAny().reply(404, { message: 'Mock: ruta no implementada' });

  console.info('[Mock API] ✅ Activa — sin backend necesario');
}
