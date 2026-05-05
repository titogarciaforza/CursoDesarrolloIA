import type { User } from '../types/user.types';
import type { Ticket } from '../types/ticket.types';
import type { Comment } from '../types/comment.types';
import type { DashboardMetrics } from '../types/dashboard.types';
import type { SavedFilter } from '../types/filter.types';

const d = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

// ── Usuarios ──────────────────────────────────────────────────────────────────
export const MOCK_USERS: User[] = [
  { id: '1', name: 'Ana García',    email: 'ana@demo.com',   role: 'admin',  active: true,  lastLogin: d(0),  createdAt: d(30), updatedAt: d(0)  },
  { id: '2', name: 'Luis Martínez', email: 'luis@demo.com',  role: 'normal', active: true,  lastLogin: d(1),  createdAt: d(30), updatedAt: d(1)  },
  { id: '3', name: 'Sara López',    email: 'sara@demo.com',  role: 'normal', active: true,  lastLogin: d(2),  createdAt: d(30), updatedAt: d(2)  },
  { id: '4', name: 'Pedro Torres',  email: 'pedro@demo.com', role: 'normal', active: true,  lastLogin: d(3),  createdAt: d(30), updatedAt: d(3)  },
  { id: '5', name: 'Mónica Ruiz',   email: 'monica@demo.com',role: 'normal', active: false, lastLogin: d(20), createdAt: d(30), updatedAt: d(20) },
];

export const MOCK_ADMIN = MOCK_USERS[0];

// ── Token JWT falso (decodificable con atob) ──────────────────────────────────
function b64(obj: object) {
  return btoa(JSON.stringify(obj)).replace(/=/g, '');
}
export const MOCK_TOKEN =
  `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({
    sub: MOCK_ADMIN.id,
    email: MOCK_ADMIN.email,
    role: MOCK_ADMIN.role,
    exp: Math.floor(Date.now() / 1000) + 86400,
  })}.mock_signature`;

// ── Tickets ───────────────────────────────────────────────────────────────────
export const MOCK_TICKETS: Ticket[] = [
  { id: '1', title: 'Diseñar pantalla de login',
    description: 'Crear el diseño de la pantalla de login.\n\n## Criterios\n- Campos email y contraseña\n- Manejo de errores con toast',
    state: 'Por Hacer', priority: 'High', tags: ['Feature'], label: 'Feature',
    assignedTo: '2', assignedToName: 'Luis Martínez', creatorId: '1', creatorName: 'Ana García',
    estimatedHours: 4, actualHours: 2, version: 1, lastModifiedBy: '1',
    createdAt: d(10), updatedAt: d(2), archived: false, archivedAt: null, archivedBy: null, archiveReason: null },

  { id: '2', title: 'Implementar autenticación JWT',
    description: 'Endpoint `POST /auth/login` que devuelva un token JWT firmado.',
    state: 'En Progreso', priority: 'Urgent', tags: ['Feature', 'Bug'], label: 'Feature',
    assignedTo: '3', assignedToName: 'Sara López', creatorId: '1', creatorName: 'Ana García',
    estimatedHours: 8, actualHours: 5, version: 2, lastModifiedBy: '3',
    createdAt: d(8), updatedAt: d(1), archived: false, archivedAt: null, archivedBy: null, archiveReason: null },

  { id: '3', title: 'Setup base de datos PostgreSQL',
    description: 'Provisionar la BD en Railway, aplicar migraciones y seeds iniciales.',
    state: 'Review', priority: 'High', tags: ['Improvement'], label: 'Improvement',
    assignedTo: '3', assignedToName: 'Sara López', creatorId: '1', creatorName: 'Ana García',
    estimatedHours: 6, actualHours: 6, version: 3, lastModifiedBy: '3',
    createdAt: d(12), updatedAt: d(3), archived: false, archivedAt: null, archivedBy: null, archiveReason: null },

  { id: '4', title: 'Crear componente Kanban Board',
    description: 'Tablero drag-and-drop con columnas por estado usando dnd-kit.',
    state: 'Listo', priority: 'Medium', tags: ['Feature'], label: 'Feature',
    assignedTo: '2', assignedToName: 'Luis Martínez', creatorId: '1', creatorName: 'Ana García',
    estimatedHours: 10, actualHours: 9, version: 4, lastModifiedBy: '2',
    createdAt: d(15), updatedAt: d(4), archived: false, archivedAt: null, archivedBy: null, archiveReason: null },

  { id: '5', title: 'Pruebas E2E del flujo de tickets',
    description: 'Cubrir con Playwright: crear, editar, transicionar y archivar tickets.',
    state: 'Por Hacer', priority: 'Medium', tags: ['Documentation'], label: 'Documentation',
    assignedTo: '4', assignedToName: 'Pedro Torres', creatorId: '1', creatorName: 'Ana García',
    estimatedHours: 12, actualHours: 0, version: 1, lastModifiedBy: null,
    createdAt: d(3), updatedAt: d(3), archived: false, archivedAt: null, archivedBy: null, archiveReason: null },

  { id: '6', title: 'Documentar API con Swagger',
    description: 'Agregar decoradores OpenAPI a todos los endpoints REST.',
    state: 'Bloqueado', priority: 'Low', tags: ['Documentation'], label: 'Documentation',
    assignedTo: '2', assignedToName: 'Luis Martínez', creatorId: '1', creatorName: 'Ana García',
    estimatedHours: 5, actualHours: 1, version: 2, lastModifiedBy: '1',
    createdAt: d(6), updatedAt: d(2), archived: false, archivedAt: null, archivedBy: null, archiveReason: null },

  { id: '7', title: 'Dashboard de métricas',
    description: 'Vista con gráficas de tickets por estado, prioridad y miembro del equipo.',
    state: 'En Progreso', priority: 'Medium', tags: ['Feature'], label: 'Feature',
    assignedTo: '2', assignedToName: 'Luis Martínez', creatorId: '1', creatorName: 'Ana García',
    estimatedHours: 8, actualHours: 3, version: 2, lastModifiedBy: '2',
    createdAt: d(5), updatedAt: d(0), archived: false, archivedAt: null, archivedBy: null, archiveReason: null },

  { id: '8', title: 'Optimizar consultas N+1 en tickets',
    description: 'Usar eager loading con `include` en Prisma para evitar N+1.',
    state: 'Listo', priority: 'High', tags: ['Improvement', 'Bug'], label: 'Improvement',
    assignedTo: '3', assignedToName: 'Sara López', creatorId: '4', creatorName: 'Pedro Torres',
    estimatedHours: 3, actualHours: 3, version: 3, lastModifiedBy: '3',
    createdAt: d(20), updatedAt: d(7), archived: false, archivedAt: null, archivedBy: null, archiveReason: null },
];

// ── Comentarios ───────────────────────────────────────────────────────────────
export const MOCK_COMMENTS: Record<string, Comment[]> = {
  '1': [
    { id: '1', ticketId: '1', author: '1', authorName: 'Ana García',    content: 'Ya tenemos los wireframes aprobados. @luis puedes empezar.', mentions: ['2'], createdAt: d(5) },
    { id: '2', ticketId: '1', author: '2', authorName: 'Luis Martínez', content: 'Entendido. Usaré los componentes de Tremor.', mentions: [], createdAt: d(4) },
  ],
  '2': [
    { id: '3', ticketId: '2', author: '3', authorName: 'Sara López',    content: 'El token tiene que incluir el rol del usuario para las guardias.', mentions: [], createdAt: d(3) },
    { id: '4', ticketId: '2', author: '1', authorName: 'Ana García',    content: 'Correcto. Incluye `sub`, `email`, `role` y `exp`.', mentions: [], createdAt: d(2) },
    { id: '5', ticketId: '2', author: '4', authorName: 'Pedro Torres',  content: '¿Usamos RS256 o HS256? @sara', mentions: ['3'], createdAt: d(1) },
  ],
  '7': [
    { id: '6', ticketId: '7', author: '2', authorName: 'Luis Martínez', content: 'Los gráficos de Tremor funcionan. Falta conectar con la API real.', mentions: [], createdAt: d(1) },
  ],
};

// ── Métricas del Dashboard ────────────────────────────────────────────────────
export const MOCK_METRICS: DashboardMetrics = {
  calculatedAt: new Date().toISOString(),
  avgVelocity: 4.2,
  closedByMonth: [
    { month: 'Feb', count: 2 },
    { month: 'Mar', count: 5 },
    { month: 'Abr', count: 3 },
    { month: 'May', count: 4 },
  ],
  distributionByState: [
    { state: 'Por Hacer',   count: 2 },
    { state: 'En Progreso', count: 2 },
    { state: 'Review',      count: 1 },
    { state: 'Bloqueado',   count: 1 },
    { state: 'Listo',       count: 2 },
  ],
  activeAssignments: [
    { userId: 2, userName: 'Luis Martínez', count: 4 },
    { userId: 3, userName: 'Sara López',    count: 2 },
    { userId: 4, userName: 'Pedro Torres',  count: 1 },
  ],
};

// ── Filtros guardados ─────────────────────────────────────────────────────────
export const MOCK_SAVED_FILTERS: SavedFilter[] = [
  { id: '1', userId: '1', name: 'Urgentes sin asignar',  filterConfig: { priorities: ['Urgent'] }, createdAt: d(5), updatedAt: d(5) },
  { id: '2', userId: '1', name: 'En progreso – Luis',    filterConfig: { states: ['En Progreso'], assignedTo: ['2'] }, createdAt: d(3), updatedAt: d(3) },
];
