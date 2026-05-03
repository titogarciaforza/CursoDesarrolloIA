# Frontend Specs — Mini Jira MVP

**Versión:** 1.1  
**Fecha:** 3 de Mayo de 2026  
**Basado en:** specs.md v1.0 · BACKLOG.md v1.0 · mermaid_design.md v2.0 · init_db.sql v1.0  
**Decisiones capturadas de:** sesión de Q&A con Product Owner / Tech Lead

---

## Índice

1. [Stack y Versiones](#1-stack-y-versiones)
2. [Dependencias](#2-dependencias)
3. [Modelo de Datos (tipos TypeScript)](#3-modelo-de-datos-tipos-typescript)
4. [Arquitectura de Componentes](#4-arquitectura-de-componentes)
5. [Estructura de Carpetas](#5-estructura-de-carpetas)
6. [Rutas (React Router v6)](#6-rutas-react-router-v6)
7. [Estado Global (Zustand)](#7-estado-global-zustand)
8. [Reglas de Negocio en Frontend](#8-reglas-de-negocio-en-frontend)
9. [Autenticación y Autorización](#9-autenticación-y-autorización)
10. [Comunicación con el Backend (Axios)](#10-comunicación-con-el-backend-axios)
11. [Testing Baseline](#11-testing-baseline)

---

## 1. Stack y Versiones

| Tecnología | Versión mínima | Rol |
|---|---|---|
| **Node.js** | 18 LTS | Runtime de desarrollo |
| **React** | 19.x | Framework UI |
| **TypeScript** | 5.x | Tipado estático |
| **Vite** | 6.x | Build tool + dev server |
| **Tailwind CSS** | 3.x | Utilidades de estilos |
| **Tremor** | 3.x (`@tremor/react`) | Biblioteca de componentes + charts integrados |
| **React Router** | v6.x | Enrutamiento SPA |
| **Zustand** | 5.x | Estado global |
| **Axios** | 1.x | Cliente HTTP |
| **React Hook Form** | 7.x | Manejo de formularios |
| **Zod** | 3.x | Validación de esquemas |
| **dnd-kit** | 6.x | Drag-and-drop (Kanban) |
| **react-markdown** | 9.x | Renderizado Markdown (preview) |
| **remark-gfm** | 4.x | Soporte GitHub Flavored Markdown |
| **react-mentions** | 4.x | Autocomplete @mentions |

> **Recharts** y **react-datepicker** se eliminan como dependencias directas: Tremor incluye `BarChart`, `LineChart`, `AreaChart`, `DonutChart` (sobre Recharts internamente) y `DateRangePicker` propios.

---

## 2. Dependencias

### 2.1 Producción (`dependencies`)

```
react, react-dom
react-router-dom
zustand
axios
react-hook-form
zod
@hookform/resolvers         # Integración RHF + Zod
@tremor/react               # Componentes UI + charts + DateRangePicker
@dnd-kit/core
@dnd-kit/sortable
@dnd-kit/utilities
react-markdown
remark-gfm
react-mentions
date-fns                    # Peer dep de Tremor DateRangePicker
```

> **Tremor** se instala como paquete npm estándar y requiere que Tailwind CSS esté configurado con el preset de Tremor en `tailwind.config.ts`. Sus charts usan Recharts internamente (peer dependency transitiva, no importar Recharts directamente).

### 2.2 Desarrollo (`devDependencies`)

```
typescript
vite
@vitejs/plugin-react        # Compatible React 19
tailwindcss
postcss
autoprefixer
vitest
@vitest/ui
@testing-library/react
@testing-library/user-event
@testing-library/jest-dom
msw                         # Mock Service Worker para tests de integración
eslint
eslint-plugin-react-hooks
@typescript-eslint/eslint-plugin
prettier
```

---

## 3. Modelo de Datos (tipos TypeScript)

Estos tipos reflejan exactamente el esquema de `init_db.sql`. Son los contratos que se usan en toda la app.

### 3.1 Enumerados

```typescript
type TicketState =
  | 'Por Hacer'
  | 'En Progreso'
  | 'Review'
  | 'Bloqueado'
  | 'Listo';

type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

type TicketTag = 'Bug' | 'Feature' | 'Improvement' | 'Documentation';

type UserRole = 'normal' | 'admin';

type NotificationEventType = 'mention' | 'assignment' | 'state_change' | 'comment';

type NotificationStatus = 'pending' | 'sent' | 'failed' | 'consolidated';
```

### 3.2 Entidades principales

```typescript
interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  lastLogin: string | null;   // ISO 8601
  createdAt: string;
  updatedAt: string;
}

interface Ticket {
  id: number;
  title: string;                      // max 120 chars
  description: string | null;         // Markdown, max 5000 chars
  state: TicketState;
  priority: TicketPriority;
  tags: TicketTag[];                  // multi-select
  assignedTo: number | null;          // user.id
  assignedToName: string | null;      // desnormalizado para UI
  creator: number;                    // user.id, readonly
  creatorName: string;                // desnormalizado para UI
  estimatedHours: number | null;      // campo opcional MVP
  actualHours: number | null;         // campo opcional MVP
  version: number;                    // optimistic locking
  lastModifiedBy: number | null;
  createdAt: string;                  // ISO 8601, readonly
  updatedAt: string;                  // ISO 8601, readonly
  archived: boolean;
  archivedAt: string | null;
  archivedBy: number | null;
  archiveReason: string | null;
}

interface Comment {
  id: number;
  ticketId: number;
  author: number;                     // user.id
  authorName: string;                 // desnormalizado; si active=false → "Usuario desactivado"
  content: string;                    // Markdown
  mentions: number[];                 // array de user.id
  createdAt: string;                  // ISO 8601; NO hay updatedAt (inmutable)
}

interface SavedFilter {
  id: number;
  userId: number;
  name: string;                       // max 100 chars
  filterConfig: FilterConfig;
  createdAt: string;
  updatedAt: string;
}
```

### 3.3 Tipos de soporte (no vienen de BD)

```typescript
/** Configuración de filtros activos */
interface FilterConfig {
  states?: TicketState[];
  priorities?: TicketPriority[];
  tags?: TicketTag[];
  assignedTo?: number[];
  creator?: number[];
  dateRange?: { from: string; to: string };  // ISO 8601
  searchText?: string;
}

/** Payload de creación de ticket */
interface CreateTicketPayload {
  title: string;
  description: string;
  priority: TicketPriority;
  tags: TicketTag[];
  assignedTo: number | null;
  estimatedHours: number | null;
}

/** Payload de actualización de ticket (todos opcionales, versionado obligatorio) */
interface UpdateTicketPayload {
  version: number;            // REQUERIDO para optimistic locking
  title?: string;
  description?: string;
  priority?: TicketPriority;
  tags?: TicketTag[];
  assignedTo?: number | null;
  estimatedHours?: number | null;
  actualHours?: number | null;
}

/** Payload de transición de estado */
interface TransitionStatePayload {
  version: number;
  newState: TicketState;
}

/** Token decodificado (payload del JWT) */
interface AuthTokenPayload {
  userId: number;
  email: string;
  role: UserRole;
  exp: number;
}

/** Métricas para el dashboard */
interface DashboardMetrics {
  closedByMonth: { month: string; count: number }[];    // últimos 6 meses
  distributionByState: { state: TicketState; count: number }[];
  avgVelocity: number;                                  // tickets/semana
  activeAssignments: { userId: number; userName: string; count: number }[];
  calculatedAt: string;
}
```

---

## 4. Arquitectura de Componentes

### 4.1 Mapa de páginas y componentes

```
App
├── AuthGuard (protege rutas privadas)
│   └── RootLayout
│       ├── Sidebar (navegación global)
│       └── <Outlet>
│           ├── /login              → LoginPage
│           ├── /tickets            → TicketsPage
│           │   ├── FilterSidebar
│           │   ├── TicketsToolbar  (toggle Kanban/Lista + búsqueda)
│           │   ├── KanbanBoard     (vista Kanban)
│           │   │   ├── KanbanColumn × 4  (Por Hacer | En Progreso | Review | Listo)
│           │   │   │   └── TicketCard × N  (arrastrable vía dnd-kit)
│           │   │   └── [DndContext, SortableContext]
│           │   └── TicketListView  (vista tabla, infinite scroll)
│           │       └── TicketRow × N
│           ├── /tickets/new        → TicketFormPage  (creación)
│           ├── /tickets/:id        → TicketDetailPage
│           │   ├── TicketHeader    (título, estado, prioridad, metadatos)
│           │   ├── TicketEditForm  (edición inline, RHF + Zod)
│           │   │   └── MarkdownEditor  (textarea + tab Preview)
│           │   ├── StateTransitionPanel  (botones de transición válidos)
│           │   ├── CommentsSection
│           │   │   ├── CommentItem × N
│           │   │   └── CommentComposer  (react-mentions + textarea)
│           │   └── TicketMetadataPanel  (creator, timestamps, versión, horas)
│           ├── /dashboard          → DashboardPage
│           │   ├── MetricCard × 4           (Tremor <Card> + <Metric>)
│           │   ├── ClosedByMonthChart       (Tremor <BarChart>)
│           │   ├── StateDistributionChart   (Tremor <DonutChart>)
│           │   ├── VelocityChart            (Tremor <AreaChart>)
│           │   └── AssignmentChart          (Tremor <BarChart> horizontal)
│           └── /admin/users        → AdminUsersPage  [solo role=admin]
│               ├── UserTable
│               │   └── UserRow × N  (activar/desactivar, reset password)
│               └── UserStatusBadge
```

### 4.2 Componentes compartidos (`components/ui/` — Tremor + custom)

| Componente | Origen | Propósito |
|---|---|---|
| `Button` | Tremor | Acciones primarias/secundarias/destructivas |
| `Badge` | Tremor | Estado, prioridad, etiquetas (con `color` prop semántico) |
| `Card` | Tremor | Contenedor de secciones (tickets, métricas, filtros) |
| `TextInput` | Tremor | Campos de texto simples (reemplaza Input) |
| `Textarea` | Tremor | Base del MarkdownEditor |
| `Select` / `SelectItem` | Tremor | Prioridad, asignación |
| `MultiSelect` / `MultiSelectItem` | Tremor | Etiquetas (multi-select) |
| `TabGroup` / `Tab` / `TabPanel` | Tremor | Edit / Preview en MarkdownEditor |
| `Table` / `TableRow` / `TableCell` | Tremor | Vista lista de tickets y tabla de usuarios |
| `Metric` + `Text` | Tremor | Valores numéricos en MetricCard |
| `Callout` | Tremor | Alerta de conflicto 409 (reemplaza ConflictAlert genérico) |
| `DateRangePicker` | Tremor | Selector de rango de fechas en FilterSidebar |
| `Divider` | Tremor | Separadores visuales |
| `BarChart` | Tremor | Tickets cerrados por mes, asignaciones |
| `AreaChart` | Tremor | Velocidad promedio |
| `DonutChart` | Tremor | Distribución por estado |
| `MarkdownEditor` | Custom | Textarea + TabGroup Preview (usa react-markdown) |
| `MentionTextarea` | Custom | Envuelve react-mentions |
| `CharCounter` | Custom | Contador "X/120" (rojo al límite) |
| `StateBadge` | Custom | Tremor `<Badge color={...}>` con color por estado |
| `PriorityBadge` | Custom | Tremor `<Badge color={...}>` con color por prioridad |
| `FilterSidebar` | Custom | Panel lateral de filtros persistente |
| `SavedFiltersList` | Custom | Lista de filtros guardados del usuario |
| `InfiniteList` | Custom | Wrapper de infinite scroll (IntersectionObserver) |
| `EmptyState` | Custom | Pantalla vacía con CTA |
| `ErrorBoundary` | Custom | Captura errores de render |
| `Toast` | Sonner (independiente) | Notificaciones de éxito/error (Tremor no incluye toast) |

### 4.3 Colores semánticos (Tremor color props + Tailwind)

Tremor acepta colores por nombre en su prop `color`. Se usan los siguientes tokens:

| Concepto | Tremor color token |
|---|---|
| Estado: Por Hacer | `slate` |
| Estado: En Progreso | `blue` |
| Estado: Review | `amber` |
| Estado: Bloqueado | `rose` |
| Estado: Listo | `emerald` |
| Prioridad: Low | `slate` |
| Prioridad: Medium | `blue` |
| Prioridad: High | `orange` |
| Prioridad: Urgent | `red` |
| Fondo global | `white` / Tailwind `gray-50` |
| Bordes | Tailwind `gray-200` |
| Tipografía principal | Tremor `gray-900` |
| Tipografía secundaria | Tremor `gray-500` |

---

## 5. Estructura de Carpetas

```
src/
├── main.tsx                         # Entry point
├── App.tsx                          # Router + providers
│
├── api/                             # Capa de comunicación con backend
│   ├── axiosInstance.ts             # Instancia Axios + interceptors
│   ├── auth.api.ts
│   ├── tickets.api.ts
│   ├── comments.api.ts
│   ├── users.api.ts
│   ├── filters.api.ts
│   └── dashboard.api.ts
│
├── store/                           # Zustand stores
│   ├── auth.store.ts
│   ├── tickets.store.ts
│   ├── filters.store.ts
│   └── ui.store.ts                  # (activeView: kanban|list, sidebarOpen, etc.)
│
├── hooks/                           # Custom hooks
│   ├── useAuth.ts
│   ├── useTickets.ts
│   ├── useTicketDetail.ts
│   ├── useComments.ts
│   ├── useUsers.ts
│   ├── useDashboard.ts
│   ├── useSavedFilters.ts
│   └── useInfiniteScroll.ts
│
├── pages/                           # Páginas (1 por ruta)
│   ├── LoginPage.tsx
│   ├── TicketsPage.tsx
│   ├── TicketFormPage.tsx           # /tickets/new
│   ├── TicketDetailPage.tsx         # /tickets/:id
│   ├── DashboardPage.tsx
│   └── AdminUsersPage.tsx
│
├── components/
│   ├── ui/                          # Re-exports tipados de Tremor
│   │   └── index.ts                 # export { Button, Badge, Card, ... } from '@tremor/react'
│   ├── layout/
│   │   ├── RootLayout.tsx
│   │   ├── AppSidebar.tsx
│   │   └── AuthGuard.tsx
│   ├── tickets/
│   │   ├── KanbanBoard.tsx
│   │   ├── KanbanColumn.tsx
│   │   ├── TicketCard.tsx
│   │   ├── TicketListView.tsx
│   │   ├── TicketRow.tsx
│   │   ├── TicketHeader.tsx
│   │   ├── TicketEditForm.tsx
│   │   ├── TicketMetadataPanel.tsx
│   │   ├── StateTransitionPanel.tsx
│   │   └── TicketFormFields.tsx     # Campos reutilizados en create + edit
│   ├── comments/
│   │   ├── CommentsSection.tsx
│   │   ├── CommentItem.tsx
│   │   └── CommentComposer.tsx
│   ├── filters/
│   │   ├── FilterSidebar.tsx
│   │   ├── FilterGroup.tsx
│   │   └── SavedFiltersList.tsx
│   ├── dashboard/
│   │   ├── MetricCard.tsx
│   │   ├── ClosedByMonthChart.tsx
│   │   ├── StateDistributionChart.tsx
│   │   ├── VelocityChart.tsx
│   │   └── AssignmentChart.tsx
│   ├── admin/
│   │   ├── UserTable.tsx
│   │   ├── UserRow.tsx
│   │   └── UserStatusBadge.tsx
│   └── shared/
│       ├── MarkdownEditor.tsx
│       ├── MentionTextarea.tsx
│       ├── CharCounter.tsx
│       ├── StateBadge.tsx
│       ├── PriorityBadge.tsx
│       ├── InfiniteList.tsx
│       ├── EmptyState.tsx
│       ├── ConflictAlert.tsx
│       └── ErrorBoundary.tsx
│
├── types/                           # Tipos TypeScript (sección 3)
│   ├── ticket.types.ts
│   ├── user.types.ts
│   ├── comment.types.ts
│   ├── filter.types.ts
│   ├── dashboard.types.ts
│   └── auth.types.ts
│
├── lib/                             # Utilidades puras
│   ├── stateMachine.ts              # Mapa de transiciones válidas
│   ├── permissions.ts               # Helpers de rol (canEdit, canArchive…)
│   ├── markdownUtils.ts             # sanitize + escape para render
│   ├── dateUtils.ts                 # format, parse con date-fns
│   └── cn.ts                        # clsx + tailwind-merge (helper de Tremor)
│
├── schemas/                         # Esquemas Zod (validación de formularios)
│   ├── ticket.schema.ts
│   ├── comment.schema.ts
│   └── login.schema.ts
│
└── test/                            # Tests
    ├── setup.ts
    ├── mocks/
    │   └── handlers.ts              # MSW handlers
    └── __tests__/
        ├── stateMachine.test.ts
        ├── permissions.test.ts
        └── components/
```

---

## 6. Rutas (React Router v6)

| Ruta | Componente | Acceso | Notas |
|---|---|---|---|
| `/` | — | Público | Redirect → `/tickets` si autenticado, `/login` si no |
| `/login` | `LoginPage` | Público | Redirect → `/tickets` si ya tiene JWT válido |
| `/tickets` | `TicketsPage` | Todos | Kanban (4 col) + toggle lista + sidebar filtros |
| `/tickets/new` | `TicketFormPage` | Todos | Formulario de creación |
| `/tickets/:id` | `TicketDetailPage` | Todos | Detalle, edición, comentarios, transición estado |
| `/dashboard` | `DashboardPage` | Todos (read-only) | Métricas precalculadas |
| `/admin/users` | `AdminUsersPage` | Solo `admin` | Gestión de usuarios |

**`AuthGuard`:** Verifica JWT en `localStorage`. Si ausente o expirado, redirige a `/login` y guarda la URL original para redirección post-login.

**`AdminGuard`:** Verifica `role === 'admin'` desde el store. Si es `normal`, redirige a `/tickets` con un toast de error.

---

## 7. Estado Global (Zustand)

### `auth.store`
```
token: string | null
user: User | null         # usuario autenticado
actions: login, logout, refreshUser
```

### `tickets.store`
```
tickets: Ticket[]
total: number
page: number
loading: boolean
activeFilter: FilterConfig
actions: fetchTickets, createTicket, updateTicket,
         transitionState, archiveTicket, loadMore
```

### `filters.store`
```
savedFilters: SavedFilter[]
activeFilterId: number | null
actions: fetchSavedFilters, saveFilter, deleteFilter, applyFilter
```

### `ui.store`
```
activeView: 'kanban' | 'list'
sidebarOpen: boolean
actions: toggleView, toggleSidebar
```

> El estado de `TicketDetailPage` (ticket activo, comentarios) se maneja con **hooks locales** (`useTicketDetail`, `useComments`) para evitar polución del store global con datos de una sola pantalla.

---

## 8. Reglas de Negocio en Frontend

### 8.1 Máquina de estados — transiciones válidas

Solo se renderizan botones para las transiciones válidas desde el estado actual. Implementado en `lib/stateMachine.ts`.

| Estado actual | Transiciones permitidas |
|---|---|
| Por Hacer | → En Progreso |
| En Progreso | → Por Hacer · → Review |
| Review | → Bloqueado · → Listo |
| Bloqueado | → En Progreso |
| Listo | *(ninguna — terminal)* |

- El estado **Bloqueado** **no aparece** en el Kanban (no tiene columna). Solo se ve en la vista lista y en el detalle del ticket (como badge + en el panel de transición).
- Drag-and-drop en Kanban solo permite soltar en columnas de destino válidas. Soltar en columna inválida revierte la animación.

### 8.2 Matriz de permisos — qué renderizar

| Elemento UI | `normal` (propio ticket) | `normal` (ticket ajeno) | `admin` |
|---|---|---|---|
| Botón "Editar" | ✅ | ❌ oculto | ✅ |
| Botón "Cambiar Estado" | ✅ | ❌ oculto | ✅ |
| Botón "Archivar" | ❌ oculto | ❌ oculto | ✅ |
| Campo "Asignado a" editable | ✅ (solo si es creator) | ❌ readonly | ✅ |
| Nav `/admin/users` | ❌ oculto | — | ✅ |
| Botones "Editar/Borrar" comentario | ❌ nunca | ❌ nunca | ❌ nunca |

### 8.3 Validación de formularios (Zod)

**Ticket (crear y editar):**
- `title`: string, minLength(1), maxLength(120) — el `CharCounter` se pone rojo al llegar a 120
- `description`: string, minLength(1), maxLength(5000) — contador visible
- `priority`: enum(`TicketPriority`)
- `tags`: array de enum(`TicketTag`), minLength(1)
- `assignedTo`: number o null — solo usuarios `active=true`
- `estimatedHours`: number positivo o null
- `actualHours`: number positivo o null

**Regla:** El botón "Guardar/Crear" permanece **deshabilitado** mientras el formulario tenga errores de validación. No se lanza ningún request al backend con campos inválidos.

**Comentario:**
- `content`: string, minLength(1), maxLength(10000)
- El botón "Enviar" queda deshabilitado si el campo está vacío.

### 8.4 Conflicto de concurrencia (HTTP 409)

Cuando el backend devuelve **409 Conflict**:
1. Se muestra el componente `ConflictAlert` con mensaje: *"Este ticket fue modificado por otro usuario. Recarga para ver los cambios."*
2. Se ofrece un botón **"Recargar ticket"** que re-fetcha `/tickets/:id`.
3. El formulario en edición queda bloqueado hasta que el usuario recargue o descarte.

### 8.5 Tickets archivados

- **Usuario `normal`:** los tickets con `archived=true` **nunca se muestran** (el store los filtra; el backend ya los excluye por defecto).
- **Admin:** puede activar el toggle "Ver archivados" en el `FilterSidebar`, que agrega `?archived=true` al request.
- El botón de acción es **"Archivar"** (nunca "Eliminar").
- Un ticket archivado puede ser "Desarchivado" por admin → vuelve al estado **"Por Hacer"**.

### 8.6 Comentarios inmutables

- No se renderizan botones "Editar" ni "Eliminar" en ningún `CommentItem`, para ningún rol.
- Si el autor tiene `active=false`, se muestra **"Usuario desactivado"** en lugar del nombre.

### 8.7 @Mentions

- `MentionTextarea` (react-mentions) muestra un dropdown al escribir `@`.
- El dropdown se alimenta de la lista de usuarios activos (pre-cargada en `auth.store` o fetched on-demand).
- Al enviar el comentario, el frontend incluye el texto con `@nombre`; el backend extrae los `user_id` correspondientes.

### 8.8 Vista Kanban — drag-and-drop

- Solo el propietario del ticket (creator) o un admin puede mover tarjetas.
- Al soltar una tarjeta en una columna, se llama inmediatamente a `transitionState()` (optimistic update).
- Si el backend responde con error, la tarjeta regresa a su columna original y se muestra un toast de error.
- El estado **Bloqueado** no tiene columna; si un ticket está en ese estado, aparece solo en la vista lista (con badge rojo).

### 8.9 Markdown — seguridad

- El contenido Markdown se renderiza con `react-markdown` + `remark-gfm`.
- **No se permite HTML crudo** (`rehype-raw` no se incluye). Tags HTML en el input se escapan.
- El `MentionTextarea` y el `MarkdownEditor` sanitizan el input antes de enviar al backend.

---

## 9. Autenticación y Autorización

### 9.1 Almacenamiento del JWT

- El JWT se guarda en **`localStorage`** bajo la clave `minijira_token`.
- Al inicio de la app (`App.tsx`), se lee el token, se valida la expiración (`exp`) y se hidrata `auth.store`.
- Si el token expiró, se limpia `localStorage` y se redirige a `/login`.

### 9.2 Ciclo de vida de la sesión

```
Login → POST /auth/login → recibe { token, user }
     → guarda en localStorage + auth.store
     → redirige a URL original (o /tickets)

Logout → limpia localStorage + auth.store → redirige a /login

JWT expirado mid-session → interceptor Axios detecta 401
                         → limpia store → redirige a /login con toast
```

### 9.3 Interceptores de Axios

- **Request interceptor:** adjunta `Authorization: Bearer <token>` a todas las requests.
- **Response interceptor:** ante HTTP 401, ejecuta logout automático; ante HTTP 409, dispara el flujo de conflicto (sección 8.4); ante HTTP 500, muestra toast genérico de error.

---

## 10. Comunicación con el Backend (Axios)

### 10.1 Base URL

Configurada vía variable de entorno Vite:
```
VITE_API_BASE_URL=http://localhost:3000/api
```

### 10.2 Endpoints consumidos

| Método | Endpoint | Componente que lo llama |
|---|---|---|
| POST | `/auth/login` | `LoginPage` |
| GET | `/users?active=true` | `TicketFormFields`, `MentionTextarea` |
| GET | `/users` | `AdminUsersPage` |
| PATCH | `/users/:id/activate` | `AdminUsersPage` |
| PATCH | `/users/:id/deactivate` | `AdminUsersPage` |
| POST | `/users/:id/reset-password` | `AdminUsersPage` |
| GET | `/tickets?[filters]&page=N` | `tickets.store` |
| POST | `/tickets` | `TicketFormPage` |
| GET | `/tickets/:id` | `TicketDetailPage` |
| PATCH | `/tickets/:id` | `TicketEditForm` |
| PATCH | `/tickets/:id/state` | `StateTransitionPanel`, Kanban DnD |
| PATCH | `/tickets/:id/archive` | `TicketDetailPage` (admin) |
| PATCH | `/tickets/:id/unarchive` | `TicketDetailPage` (admin) |
| GET | `/tickets/:id/comments` | `CommentsSection` |
| POST | `/tickets/:id/comments` | `CommentComposer` |
| GET | `/filters` | `SavedFiltersList` |
| POST | `/filters` | `FilterSidebar` |
| DELETE | `/filters/:id` | `SavedFiltersList` |
| GET | `/dashboard/metrics` | `DashboardPage` |

### 10.3 Parámetros de paginación

```
GET /tickets?state=En Progreso&priority=High&page=1&limit=20
```

- `page` inicia en 1.
- `limit` fijo en 20 ítems por carga.
- El hook `useInfiniteScroll` usa `IntersectionObserver` para detectar el scroll al final de la lista y despacha `loadMore()`.

---

## 11. Testing Baseline

| Tipo | Herramienta | Cobertura objetivo | Qué testear |
|---|---|---|---|
| **Unit** | Vitest | 80% | `stateMachine.ts`, `permissions.ts`, schemas Zod |
| **Componentes** | React Testing Library | 80% | `TicketCard`, `TicketEditForm`, `StateTransitionPanel`, `CommentComposer`, `FilterSidebar` |
| **Integración** | RTL + MSW | Flows críticos | Login flow · Create ticket · Transition state · Add comment · HTTP 409 conflict |
| **E2E** | Cypress o Playwright (opcional MVP) | Scenarios BDD | Flujo completo usuario → Kanban → detalle → comentario |

### Escenarios prioritarios de test (de BACKLOG.md EC-002)

- Título vacío → botón deshabilitado, sin request.
- Título > 120 chars → input bloqueado, contador rojo.
- Descripción > 5000 chars → input bloqueado.
- XSS en comentario → renderizado como texto literal (no HTML).
- HTTP 409 → `ConflictAlert` visible, formulario bloqueado.
- Rol `normal` → botón "Archivar" no visible en ticket ajeno.
- Kanban → soltar en columna inválida → revierte posición.

---

## Apéndice: Decisiones registradas en sesión Q&A

| # | Pregunta | Decisión |
|---|---|---|
| 1 | ¿TypeScript? | Sí — TypeScript + Vite |
| 2 | ¿UI library? | **Tremor** (`@tremor/react`) — actualizado de Shadcn/ui |
| 3 | ¿DnD library? | dnd-kit (react-beautiful-dnd descartado — sin mantenimiento activo) |
| 4 | ¿Charts? | **Tremor built-in** (BarChart, AreaChart, DonutChart) — actualizado de Recharts directo |
| 5 | ¿Router? | React Router v6 |
| 6 | ¿Detalle ticket: modal o página? | Página dedicada `/tickets/:id` |
| 7 | ¿Editor Markdown? | Textarea simple + tab Preview |
| 8 | ¿@mentions con autocomplete? | Sí — dropdown al escribir `@` (react-mentions) |
| 9 | ¿Horas estimadas/reales en MVP? | Sí — campos opcionales |
| 10 | ¿"Bloqueado" en Kanban? | No tiene columna; solo visible en vista lista y detalle |
| 11 | ¿Vista lista en MVP? | Sí — toggle Kanban / Lista |
| 12 | ¿Paginación? | Infinite scroll (IntersectionObserver) |
| 13 | ¿Admin Users view en MVP? | Sí — ruta `/admin/users` |
| 14 | ¿Panel de filtros? | Sidebar lateral persistente |
| 15 | ¿JWT storage? | `localStorage` (clave `minijira_token`) |

---

**Estado:** BORRADOR — pendiente de confirmación  
**Próximo paso:** Confirmar documento → inicio de implementación

---

### Historial de cambios

| Versión | Fecha | Cambio |
|---|---|---|
| 1.0 | 3 May 2026 | Documento inicial |
| 1.1 | 3 May 2026 | Stack actualizado: React 18 → 19, Shadcn/ui → Tremor, Vite 5 → 6, Zustand 4 → 5, Recharts/react-datepicker eliminados (cubiertos por Tremor) |
