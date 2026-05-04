# Mini Jira — Backend Specifications

## 1. Overview

REST API backend for the Mini Jira project. Serves the existing React frontend located in the same monorepo.

| Property | Value |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| ORM | Drizzle ORM |
| Database | SQLite (development) |
| Auth | JWT — 24h expiration |
| Base URL | `/api/v1` |
| Port | `3000` |
| Location in monorepo | `/backend` |

---

## 2. Authentication

### Mechanism
- JWT issued on login with payload: `{ sub: userId, email, role, exp }`.
- Expiration: **24 hours**.
- Client stores token in `localStorage` under key `minijira_token`.
- Every protected request must include: `Authorization: Bearer <token>`.
- A `401` response means the token is missing, invalid, or expired.

### Self-registration
Any person can create an account via `POST /api/v1/auth/register`. The first registered user **or** users created directly in the database may be assigned the `admin` role; all others default to `normal`.

### Password hashing
Passwords are hashed with **bcrypt** (minimum 10 rounds) before persistence. Plain-text passwords are never stored.

---

## 3. Domain Rules (source of truth: CLAUDE.md)

### Ticket states (case-sensitive)
```
'Por Hacer' | 'En Progreso' | 'Review' | 'Bloqueado' | 'Listo'
```

### Allowed state transitions
| From | To |
|---|---|
| Por Hacer | En Progreso |
| En Progreso | Por Hacer |
| En Progreso | Review |
| Review | En Progreso |
| Review | Bloqueado |
| Review | Listo ← TERMINAL |
| Bloqueado | En Progreso |

- `Listo` is a terminal state — no transitions out.
- Any other transition must return `HTTP 422 Unprocessable Entity`.

### Priorities
```
'Low' | 'Medium' | 'High' | 'Urgent'
```

### Labels
```
'Bug' | 'Feature' | 'Improvement' | 'Documentation'
```

### User roles
```
'normal' | 'admin'
```

### Field limits
| Field | Max length | Enforcement |
|---|---|---|
| `title` | 120 chars | Backend validation |
| `description` | 5000 chars | Backend validation |

### Concurrency control
- Every ticket has an integer `version` field starting at `1`.
- `PUT /api/v1/tickets/:id` must include `version` in the request body.
- If `request.version < stored.version` → respond `HTTP 409 Conflict`.
- On a successful update, `version` is incremented by 1.

### Permissions matrix
| Action | normal | admin |
|---|---|---|
| Read all tickets | ✅ | ✅ |
| Create ticket | ✅ | ✅ |
| Edit own ticket | ✅ | ✅ |
| Edit other's ticket | ❌ | ✅ |
| Change state (own) | ✅ | ✅ |
| Change state (other's) | ❌ | ✅ |
| Archive / restore ticket | ❌ | ✅ |
| Deactivate / activate user | ❌ | ✅ |
| View archived tickets | ❌ | ✅ |

---

## 4. Entities

### 4.1 User
| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key, auto-generated |
| `name` | string | Required |
| `email` | string | Required, unique |
| `passwordHash` | string | bcrypt hash, never returned in API responses |
| `role` | enum | `normal` \| `admin`, default `normal` |
| `deactivatedAt` | datetime \| null | Soft-delete; null = active |
| `createdAt` | datetime | Auto |
| `updatedAt` | datetime | Auto |

### 4.2 Ticket
| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key, auto-generated |
| `title` | string | Required, max 120 chars |
| `description` | string \| null | Max 5000 chars |
| `state` | enum | `Por Hacer` \| `En Progreso` \| `Review` \| `Bloqueado` \| `Listo`, default `Por Hacer` |
| `priority` | enum | `Low` \| `Medium` \| `High` \| `Urgent`, default `Medium` |
| `label` | enum | `Bug` \| `Feature` \| `Improvement` \| `Documentation` |
| `version` | integer | Starts at `1`, incremented on every update |
| `creatorId` | UUID | FK → users.id |
| `archivedAt` | datetime \| null | Soft-delete; null = active |
| `createdAt` | datetime | Auto |
| `updatedAt` | datetime | Auto |

### 4.3 SavedFilter
| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key, auto-generated |
| `userId` | UUID | FK → users.id |
| `name` | string | Required, display name for the filter |
| `filterConfig` | JSON string | Stores `{ state?, priority?, label?, search? }` |
| `createdAt` | datetime | Auto |
| `updatedAt` | datetime | Auto |

---

## 5. API Endpoints

### 5.1 Auth — `/api/v1/auth`

#### `POST /api/v1/auth/register`
Register a new user.

**Request body:**
```json
{
  "name": "string (required)",
  "email": "string (required, valid email)",
  "password": "string (required, min 8 chars)"
}
```

**Responses:**
- `201 Created` — `{ id, name, email, role, createdAt }`
- `400 Bad Request` — validation error
- `409 Conflict` — email already in use

---

#### `POST /api/v1/auth/login`
Authenticate and receive a JWT.

**Request body:**
```json
{
  "email": "string (required)",
  "password": "string (required)"
}
```

**Responses:**
- `200 OK` — `{ token, user: { id, name, email, role } }`
- `400 Bad Request` — validation error
- `401 Unauthorized` — invalid credentials
- `403 Forbidden` — account is deactivated

---

#### `GET /api/v1/auth/me`
Return the authenticated user's profile. Requires JWT.

**Responses:**
- `200 OK` — `{ id, name, email, role, createdAt }`
- `401 Unauthorized`

---

### 5.2 Tickets — `/api/v1/tickets`

All ticket endpoints require a valid JWT.

#### `GET /api/v1/tickets`
List active (non-archived) tickets. Supports filters.

**Query parameters:**
| Param | Type | Description |
|---|---|---|
| `state` | string | Filter by exact state value |
| `priority` | string | Filter by exact priority value |
| `label` | string | Filter by exact label value |
| `search` | string | Full-text search on `title` and `description` |

**Responses:**
- `200 OK` — `Ticket[]`

---

#### `POST /api/v1/tickets`
Create a new ticket. Creator is set to the authenticated user.

**Request body:**
```json
{
  "title": "string (required, max 120)",
  "description": "string (optional, max 5000)",
  "priority": "Low | Medium | High | Urgent (required)",
  "label": "Bug | Feature | Improvement | Documentation (required)",
  "state": "Por Hacer | En Progreso | ... (optional, default: Por Hacer)"
}
```

**Responses:**
- `201 Created` — full `Ticket` object
- `400 Bad Request` — validation error
- `401 Unauthorized`

---

#### `GET /api/v1/tickets/:id`
Get a single ticket by ID.

**Responses:**
- `200 OK` — full `Ticket` object
- `401 Unauthorized`
- `404 Not Found`

---

#### `PUT /api/v1/tickets/:id`
Full update of a ticket. `version` is required for optimistic concurrency.

**Request body:**
```json
{
  "title": "string (required, max 120)",
  "description": "string (optional, max 5000)",
  "priority": "Low | Medium | High | Urgent (required)",
  "label": "Bug | Feature | Improvement | Documentation (required)",
  "version": "integer (required, must match current version)"
}
```

**Responses:**
- `200 OK` — updated `Ticket` object (with incremented `version`)
- `400 Bad Request` — validation error
- `401 Unauthorized`
- `403 Forbidden` — not the creator, and requester is not admin
- `404 Not Found`
- `409 Conflict` — version mismatch

---

#### `PATCH /api/v1/tickets/:id/state`
Transition ticket state following the allowed state machine.

**Request body:**
```json
{
  "state": "Por Hacer | En Progreso | Review | Bloqueado | Listo (required)"
}
```

**Responses:**
- `200 OK` — updated `Ticket` object
- `400 Bad Request` — validation error
- `401 Unauthorized`
- `403 Forbidden` — not the creator and not admin
- `404 Not Found`
- `422 Unprocessable Entity` — transition not allowed by state machine

---

#### `PATCH /api/v1/tickets/:id/archive`
Archive a ticket (soft-delete). **Admin only.**

**Responses:**
- `200 OK` — `{ message: "Ticket archived" }`
- `401 Unauthorized`
- `403 Forbidden`
- `404 Not Found`

---

#### `PATCH /api/v1/tickets/:id/restore`
Restore an archived ticket. **Admin only.**

**Responses:**
- `200 OK` — `{ message: "Ticket restored" }`
- `401 Unauthorized`
- `403 Forbidden`
- `404 Not Found`

---

#### `GET /api/v1/tickets/archived`
List all archived tickets. **Admin only.**

**Responses:**
- `200 OK` — `Ticket[]`
- `401 Unauthorized`
- `403 Forbidden`

---

### 5.3 Users — `/api/v1/users`

All user-management endpoints require a valid JWT with role `admin`.

#### `GET /api/v1/users`
List all users (active and inactive).

**Responses:**
- `200 OK` — `User[]` (without `passwordHash`)

---

#### `GET /api/v1/users/:id`
Get a single user.

**Responses:**
- `200 OK` — `User` (without `passwordHash`)
- `404 Not Found`

---

#### `PATCH /api/v1/users/:id/deactivate`
Soft-delete a user (sets `deactivatedAt`). **Admin only.**

**Responses:**
- `200 OK` — `{ message: "User deactivated" }`
- `403 Forbidden`
- `404 Not Found`

---

#### `PATCH /api/v1/users/:id/activate`
Re-activate a deactivated user (clears `deactivatedAt`). **Admin only.**

**Responses:**
- `200 OK` — `{ message: "User activated" }`
- `403 Forbidden`
- `404 Not Found`

---

### 5.4 Saved Filters — `/api/v1/filters`

All saved-filter endpoints require a valid JWT. Users can only access their own filters.

#### `GET /api/v1/filters`
List all saved filters for the authenticated user.

**Responses:**
- `200 OK` — `SavedFilter[]`

---

#### `POST /api/v1/filters`
Create a new saved filter.

**Request body:**
```json
{
  "name": "string (required)",
  "filterConfig": {
    "state": "string (optional)",
    "priority": "string (optional)",
    "label": "string (optional)",
    "search": "string (optional)"
  }
}
```

**Responses:**
- `201 Created` — full `SavedFilter` object
- `400 Bad Request` — validation error

---

#### `PUT /api/v1/filters/:id`
Update a saved filter.

**Request body:**
```json
{
  "name": "string (optional)",
  "filterConfig": "object (optional)"
}
```

**Responses:**
- `200 OK` — updated `SavedFilter` object
- `400 Bad Request`
- `403 Forbidden` — filter belongs to another user
- `404 Not Found`

---

#### `DELETE /api/v1/filters/:id`
Delete a saved filter.

**Responses:**
- `204 No Content`
- `403 Forbidden` — filter belongs to another user
- `404 Not Found`

---

## 6. Error Response Shape

All errors return a consistent JSON body:

```json
{
  "error": {
    "code": "VALIDATION_ERROR | NOT_FOUND | UNAUTHORIZED | FORBIDDEN | CONFLICT | UNPROCESSABLE | INTERNAL_ERROR",
    "message": "Human-readable description",
    "details": [ ... ]
  }
}
```

`details` is an array and is only present on validation errors (field-level messages).

---

## 7. Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `3000` | Server port |
| `DATABASE_URL` | Yes | — | SQLite file path (e.g., `./db/minijira.db`) |
| `JWT_SECRET` | Yes | — | Secret key for signing JWTs |
| `BCRYPT_ROUNDS` | No | `10` | bcrypt cost factor |
| `NODE_ENV` | No | `development` | Environment |

---

## 8. Folder Structure (proposed)

```
backend/
├── src/
│   ├── db/
│   │   ├── schema.ts          # Drizzle schema definitions
│   │   └── index.ts           # Drizzle client setup
│   ├── middleware/
│   │   ├── auth.ts            # JWT verification middleware
│   │   └── requireAdmin.ts    # Role guard middleware
│   ├── routes/
│   │   ├── auth.ts
│   │   ├── tickets.ts
│   │   ├── users.ts
│   │   └── filters.ts
│   ├── services/
│   │   ├── authService.ts
│   │   ├── ticketService.ts
│   │   ├── userService.ts
│   │   └── filterService.ts
│   ├── lib/
│   │   ├── stateMachine.ts    # Ticket transition validation
│   │   └── permissions.ts     # Permission checks
│   ├── schemas/               # Zod validation schemas
│   └── index.ts               # Express app entry point
├── drizzle/
│   └── migrations/            # Auto-generated by drizzle-kit
├── .env.example
├── drizzle.config.ts
├── package.json
└── tsconfig.json
```

---

## 9. Out of Scope (this version)

- Comments on tickets
- Password reset flow
- Assignee field on tickets
- Pagination on ticket list
- OAuth / social login
- Email notifications
- File attachments
