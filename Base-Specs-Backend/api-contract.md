# API Contract — Mini Jira Backend

> **Audiencia:** Desarrolladores de frontend.  
> **Fuente de verdad del dominio:** `CLAUDE.md` y `specs.md`.  
> **Base URL:** `http://localhost:3000/api/v1`  
> **Última actualización:** 3 de Mayo de 2026

---

## Estado de implementación

| Grupo | Endpoint | Estado |
|---|---|---|
| Auth | `POST /auth/register` | 🔜 Pendiente |
| Auth | `POST /auth/login` | 🔜 Pendiente |
| Auth | `GET /auth/me` | 🔜 Pendiente |
| Tickets | `GET /tickets` | ✅ Implementado |
| Tickets | `POST /tickets` | ✅ Implementado |
| Tickets | `GET /tickets/archived` | 🔜 Pendiente |
| Tickets | `GET /tickets/:id` | 🔜 Pendiente |
| Tickets | `PUT /tickets/:id` | 🔜 Pendiente |
| Tickets | `PATCH /tickets/:id/state` | 🔜 Pendiente |
| Tickets | `PATCH /tickets/:id/archive` | 🔜 Pendiente |
| Tickets | `PATCH /tickets/:id/restore` | 🔜 Pendiente |
| Users | `GET /users` | 🔜 Pendiente |
| Users | `GET /users/:id` | 🔜 Pendiente |
| Users | `PATCH /users/:id/deactivate` | 🔜 Pendiente |
| Users | `PATCH /users/:id/activate` | 🔜 Pendiente |
| Filters | `GET /filters` | 🔜 Pendiente |
| Filters | `POST /filters` | 🔜 Pendiente |
| Filters | `PUT /filters/:id` | 🔜 Pendiente |
| Filters | `DELETE /filters/:id` | 🔜 Pendiente |

---

## Tipos TypeScript (copiar al frontend)

```typescript
// ── Enums ────────────────────────────────────────────────────────────────────
export type TicketState  = 'Por Hacer' | 'En Progreso' | 'Review' | 'Bloqueado' | 'Listo';
export type Priority     = 'Low' | 'Medium' | 'High' | 'Urgent';
export type Label        = 'Bug' | 'Feature' | 'Improvement' | 'Documentation';
export type UserRole     = 'normal' | 'admin';

// ── Entidades ────────────────────────────────────────────────────────────────
export interface User {
  id:             string;        // UUID
  name:           string;
  email:          string;
  role:           UserRole;
  deactivatedAt:  number | null; // Unix ms, null = active
  createdAt:      number;        // Unix ms
  updatedAt:      number;        // Unix ms
  // passwordHash nunca se incluye en respuestas
}

export interface Ticket {
  id:           string;          // UUID
  title:        string;          // max 120 chars
  description:  string | null;   // max 5000 chars
  state:        TicketState;
  priority:     Priority;
  label:        Label;
  version:      number;          // optimistic concurrency counter, empieza en 1
  creatorId:    string;          // UUID → User.id
  archivedAt:   number | null;   // Unix ms, null = active
  createdAt:    number;          // Unix ms
  updatedAt:    number;          // Unix ms
}

export interface SavedFilter {
  id:           string;          // UUID
  userId:       string;          // UUID → User.id
  name:         string;
  filterConfig: FilterConfig;
  createdAt:    number;          // Unix ms
  updatedAt:    number;          // Unix ms
}

export interface FilterConfig {
  state?:    string;
  priority?: string;
  label?:    string;
  search?:   string;
}

// ── JWT Payload ───────────────────────────────────────────────────────────────
export interface JwtPayload {
  sub:   string;   // userId
  email: string;
  role:  UserRole;
  exp:   number;   // Unix seconds
}

// ── Error shape ───────────────────────────────────────────────────────────────
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'UNPROCESSABLE'
  | 'INTERNAL_ERROR';

export interface ApiError {
  error: {
    code:     ErrorCode;
    message:  string;
    details?: Array<{ field?: string; message: string }>;
  };
}
```

---

## Autenticación

Todos los endpoints excepto `POST /auth/register` y `POST /auth/login` requieren JWT.

```
Authorization: Bearer <token>
```

- Token almacenado en `localStorage` bajo la clave `minijira_token`.
- Expiración: **24 horas**.
- Respuesta `401` → limpiar token + redirigir a `/login`.

---

## Shape de error (todos los endpoints)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      { "field": "title", "message": "Max 120 characters" }
    ]
  }
}
```

`details` solo aparece en errores de validación (`400`).

---

## Auth — `/api/v1/auth`

---

### `POST /auth/register` 🔜

Registra un nuevo usuario. No requiere token.

**Request**
```json
{
  "name":     "string (requerido)",
  "email":    "string (requerido, email válido)",
  "password": "string (requerido, mín 8 chars)"
}
```

**Responses**

| Status | Body |
|---|---|
| `201 Created` | `{ id, name, email, role, createdAt }` |
| `400 Bad Request` | `ApiError` — validación |
| `409 Conflict` | `ApiError` — email ya registrado |

---

### `POST /auth/login` 🔜

Autentica y devuelve JWT.

**Request**
```json
{
  "email":    "string (requerido)",
  "password": "string (requerido)"
}
```

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `{ token: string, user: { id, name, email, role } }` |
| `400 Bad Request` | `ApiError` — validación |
| `401 Unauthorized` | `ApiError` — credenciales inválidas |
| `403 Forbidden` | `ApiError` — cuenta desactivada |

---

### `GET /auth/me` 🔜

Perfil del usuario autenticado.

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `{ id, name, email, role, createdAt }` |
| `401 Unauthorized` | `ApiError` |

---

## Tickets — `/api/v1/tickets`

Todos requieren JWT.

---

### `GET /tickets` ✅

Lista tickets activos (no archivados). Soporta filtros via query params.

**Query params** — todos opcionales

| Param | Tipo | Valores válidos |
|---|---|---|
| `state` | string | `Por Hacer` \| `En Progreso` \| `Review` \| `Bloqueado` \| `Listo` |
| `priority` | string | `Low` \| `Medium` \| `High` \| `Urgent` |
| `label` | string | `Bug` \| `Feature` \| `Improvement` \| `Documentation` |
| `search` | string | Texto libre, máx 200 chars (LIKE en `title` + `description`) |

**Ejemplo**
```
GET /api/v1/tickets?state=En%20Progreso&priority=High
```

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `Ticket[]` ordenado por `createdAt DESC` |
| `400 Bad Request` | `ApiError` — query param inválido |
| `401 Unauthorized` | `ApiError` |

**Ejemplo de respuesta `200`**
```json
[
  {
    "id": "a1b2c3d4-...",
    "title": "Fix login bug",
    "description": "Users can't log in with Google",
    "state": "En Progreso",
    "priority": "High",
    "label": "Bug",
    "version": 2,
    "creatorId": "u1u2u3-...",
    "archivedAt": null,
    "createdAt": 1746326400000,
    "updatedAt": 1746412800000
  }
]
```

---

### `POST /tickets` ✅

Crea un ticket. El `creatorId` se toma del JWT — **no enviarlo en el body**.

**Request body**
```json
{
  "title":       "string (requerido, máx 120)",
  "description": "string (opcional, máx 5000)",
  "priority":    "Low | Medium | High | Urgent (requerido)",
  "label":       "Bug | Feature | Improvement | Documentation (requerido)",
  "state":       "Por Hacer | ... (opcional, default: 'Por Hacer')"
}
```

**Responses**

| Status | Body |
|---|---|
| `201 Created` | `Ticket` (objeto completo) |
| `400 Bad Request` | `ApiError` — validación |
| `401 Unauthorized` | `ApiError` |

**Ejemplo de request**
```json
{
  "title":    "Implementar filtro por fecha",
  "priority": "Medium",
  "label":    "Feature"
}
```

**Ejemplo de respuesta `201`**
```json
{
  "id": "f7e8d9c0-...",
  "title": "Implementar filtro por fecha",
  "description": null,
  "state": "Por Hacer",
  "priority": "Medium",
  "label": "Feature",
  "version": 1,
  "creatorId": "u1u2u3-...",
  "archivedAt": null,
  "createdAt": 1746499200000,
  "updatedAt": 1746499200000
}
```

---

### `GET /tickets/archived` 🔜 — Admin only

Lista tickets archivados.

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `Ticket[]` |
| `401 Unauthorized` | `ApiError` |
| `403 Forbidden` | `ApiError` — rol insuficiente |

---

### `GET /tickets/:id` 🔜

Obtiene un ticket por ID.

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `Ticket` |
| `401 Unauthorized` | `ApiError` |
| `404 Not Found` | `ApiError` |

---

### `PUT /tickets/:id` 🔜

Actualización completa. Requiere `version` para control de concurrencia optimista.

> ⚠️ Si `version` en el request es menor que la versión almacenada → `409 Conflict`.  
> Ante un `409`, refrescar el ticket con `GET /tickets/:id` antes de reintentar.

**Request body**
```json
{
  "title":       "string (requerido, máx 120)",
  "description": "string (opcional, máx 5000)",
  "priority":    "Low | Medium | High | Urgent (requerido)",
  "label":       "Bug | Feature | Improvement | Documentation (requerido)",
  "version":     2
}
```

**Responses**

| Status | Body | Cuándo |
|---|---|---|
| `200 OK` | `Ticket` con `version` incrementado | Éxito |
| `400 Bad Request` | `ApiError` | Validación fallida |
| `401 Unauthorized` | `ApiError` | Sin token |
| `403 Forbidden` | `ApiError` | No es el creador ni admin |
| `404 Not Found` | `ApiError` | ID inexistente |
| `409 Conflict` | `ApiError` | Version mismatch |

---

### `PATCH /tickets/:id/state` 🔜

Transiciona el estado siguiendo la máquina de estados.

**Máquina de estados**
```
Por Hacer   ↔  En Progreso
En Progreso →  Review
Review      →  Bloqueado
Review      →  Listo          ← TERMINAL (sin salida)
Bloqueado   →  En Progreso
```

**Request body**
```json
{
  "state": "Por Hacer | En Progreso | Review | Bloqueado | Listo"
}
```

**Responses**

| Status | Body | Cuándo |
|---|---|---|
| `200 OK` | `Ticket` actualizado | Éxito |
| `400 Bad Request` | `ApiError` | Estado inválido |
| `401 Unauthorized` | `ApiError` | Sin token |
| `403 Forbidden` | `ApiError` | No es el creador ni admin |
| `404 Not Found` | `ApiError` | ID inexistente |
| `422 Unprocessable Entity` | `ApiError` | Transición no permitida |

---

### `PATCH /tickets/:id/archive` 🔜 — Admin only

Archiva un ticket (soft-delete).

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `{ message: "Ticket archived" }` |
| `401 Unauthorized` | `ApiError` |
| `403 Forbidden` | `ApiError` |
| `404 Not Found` | `ApiError` |

---

### `PATCH /tickets/:id/restore` 🔜 — Admin only

Restaura un ticket archivado.

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `{ message: "Ticket restored" }` |
| `401 Unauthorized` | `ApiError` |
| `403 Forbidden` | `ApiError` |
| `404 Not Found` | `ApiError` |

---

## Users — `/api/v1/users`

Todos requieren JWT con rol `admin`.

---

### `GET /users` 🔜

Lista todos los usuarios (activos e inactivos). `passwordHash` nunca se incluye.

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `User[]` |
| `401 Unauthorized` | `ApiError` |
| `403 Forbidden` | `ApiError` |

---

### `GET /users/:id` 🔜

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `User` |
| `401 Unauthorized` | `ApiError` |
| `403 Forbidden` | `ApiError` |
| `404 Not Found` | `ApiError` |

---

### `PATCH /users/:id/deactivate` 🔜 — Admin only

Soft-delete del usuario (setea `deactivatedAt`).

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `{ message: "User deactivated" }` |
| `403 Forbidden` | `ApiError` |
| `404 Not Found` | `ApiError` |

---

### `PATCH /users/:id/activate` 🔜 — Admin only

Re-activa un usuario (limpia `deactivatedAt`).

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `{ message: "User activated" }` |
| `403 Forbidden` | `ApiError` |
| `404 Not Found` | `ApiError` |

---

## Filters — `/api/v1/filters`

Todos requieren JWT. Cada usuario solo puede acceder a sus propios filtros.

---

### `GET /filters` 🔜

Lista los filtros guardados del usuario autenticado.

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `SavedFilter[]` |
| `401 Unauthorized` | `ApiError` |

---

### `POST /filters` 🔜

**Request body**
```json
{
  "name": "string (requerido)",
  "filterConfig": {
    "state":    "string (opcional)",
    "priority": "string (opcional)",
    "label":    "string (opcional)",
    "search":   "string (opcional)"
  }
}
```

**Responses**

| Status | Body |
|---|---|
| `201 Created` | `SavedFilter` |
| `400 Bad Request` | `ApiError` |
| `401 Unauthorized` | `ApiError` |

---

### `PUT /filters/:id` 🔜

**Request body**
```json
{
  "name":         "string (opcional)",
  "filterConfig": "object (opcional)"
}
```

**Responses**

| Status | Body |
|---|---|
| `200 OK` | `SavedFilter` actualizado |
| `400 Bad Request` | `ApiError` |
| `403 Forbidden` | `ApiError` — filtro de otro usuario |
| `404 Not Found` | `ApiError` |

---

### `DELETE /filters/:id` 🔜

**Responses**

| Status | Body |
|---|---|
| `204 No Content` | — |
| `403 Forbidden` | `ApiError` |
| `404 Not Found` | `ApiError` |

---

## Notas de integración para el frontend

### Timestamps
Todos los campos `*At` (ej. `createdAt`, `updatedAt`, `archivedAt`) son enteros en **milisegundos Unix** — compatibles directamente con `new Date(ticket.createdAt)`.

### Concurrencia optimista (PUT /tickets/:id)
```typescript
// Flujo recomendado
async function updateTicket(id: string, data: UpdateTicketInput) {
  try {
    return await api.put(`/tickets/${id}`, data);
  } catch (err) {
    if (err.status === 409) {
      // Refrescar el ticket para obtener la versión actual
      const fresh = await api.get(`/tickets/${id}`);
      // Notificar al usuario que el ticket cambió y mostrar la versión fresca
    }
  }
}
```

### Manejo de 401
```typescript
// Interceptor Axios recomendado
axios.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('minijira_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);
```

### Búsqueda con `search`
El parámetro `search` usa `LIKE` en SQLite — sensible a mayúsculas para caracteres no-ASCII. Codificar con `encodeURIComponent` antes de añadir a la URL.

```typescript
const params = new URLSearchParams();
if (search) params.set('search', search);
const res = await api.get(`/tickets?${params.toString()}`);
```
