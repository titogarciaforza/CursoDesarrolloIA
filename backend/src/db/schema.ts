import { sqliteTable, text, integer, index, uniqueIndex, check } from 'drizzle-orm/sqlite-core';
import { sql, relations } from 'drizzle-orm';

// ─────────────────────────────────────────────────────────────────────────────
// users
// Soft-delete via deactivated_at (null = active).
// ─────────────────────────────────────────────────────────────────────────────
export const users = sqliteTable(
  'users',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    name: text('name').notNull(),

    email: text('email').notNull(),

    /** bcrypt hash (min 10 rounds). Never returned in API responses. */
    passwordHash: text('password_hash').notNull(),

    /** Enforced at DB level via CHECK constraint below. */
    role: text('role', { enum: ['normal', 'admin'] })
      .notNull()
      .default('normal'),

    /**
     * Unix ms timestamp. null = active user.
     * Set via PATCH /api/v1/users/:id/deactivate
     * Cleared via PATCH /api/v1/users/:id/activate
     */
    deactivatedAt: integer('deactivated_at'),

    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch('now') * 1000)`),

    /** Must be updated manually on every write — not auto-updated by SQLite. */
    updatedAt: integer('updated_at')
      .notNull()
      .default(sql`(unixepoch('now') * 1000)`),
  },
  (table) => ({
    // Named unique index as defined in database-schema.yaml
    emailIdx: uniqueIndex('users_email_idx').on(table.email),

    // DB-level role enforcement (redundant with enum type but explicit)
    roleCheck: check(
      'users_role_check',
      sql`${table.role} IN ('normal', 'admin')`,
    ),
  }),
);

// ─────────────────────────────────────────────────────────────────────────────
// tickets
// Soft-delete via archived_at (null = active).
// Optimistic concurrency via version field.
// State machine transitions enforced in src/lib/stateMachine.ts.
// ─────────────────────────────────────────────────────────────────────────────
export const tickets = sqliteTable(
  'tickets',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    /** Max 120 chars — enforced by DB CHECK constraint below. */
    title: text('title').notNull(),

    /** Max 5000 chars, optional — enforced by DB CHECK constraint below. */
    description: text('description'),

    /**
     * Kanban state. Terminal state: 'Listo' (no transitions out).
     * Allowed transitions are enforced in src/lib/stateMachine.ts, not here.
     */
    state: text('state', {
      enum: ['Por Hacer', 'En Progreso', 'Review', 'Bloqueado', 'Listo'],
    })
      .notNull()
      .default('Por Hacer'),

    priority: text('priority', {
      enum: ['Low', 'Medium', 'High', 'Urgent'],
    })
      .notNull()
      .default('Medium'),

    label: text('label', {
      enum: ['Bug', 'Feature', 'Improvement', 'Documentation'],
    }).notNull(),

    /**
     * Optimistic concurrency counter. Starts at 1.
     * Incremented on every successful PUT /api/v1/tickets/:id.
     * request.version < stored.version → HTTP 409 Conflict.
     */
    version: integer('version').notNull().default(1),

    /** FK → users.id. RESTRICT prevents deleting a user with tickets. */
    creatorId: text('creator_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),

    /**
     * Unix ms timestamp. null = active ticket.
     * Set via PATCH /api/v1/tickets/:id/archive (admin only).
     * Cleared via PATCH /api/v1/tickets/:id/restore (admin only).
     */
    archivedAt: integer('archived_at'),

    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch('now') * 1000)`),

    updatedAt: integer('updated_at')
      .notNull()
      .default(sql`(unixepoch('now') * 1000)`),
  },
  (table) => ({
    // ── Indexes ──────────────────────────────────────────────────────────────
    stateIdx:      index('tickets_state_idx').on(table.state),
    priorityIdx:   index('tickets_priority_idx').on(table.priority),
    labelIdx:      index('tickets_label_idx').on(table.label),
    creatorIdx:    index('tickets_creator_idx').on(table.creatorId),
    archivedAtIdx: index('tickets_archived_at_idx').on(table.archivedAt),

    // ── CHECK constraints ─────────────────────────────────────────────────────
    titleLenCheck: check(
      'tickets_title_length_check',
      sql`length(${table.title}) <= 120`,
    ),
    descLenCheck: check(
      'tickets_description_length_check',
      sql`${table.description} IS NULL OR length(${table.description}) <= 5000`,
    ),
    stateCheck: check(
      'tickets_state_check',
      sql`${table.state} IN ('Por Hacer', 'En Progreso', 'Review', 'Bloqueado', 'Listo')`,
    ),
    priorityCheck: check(
      'tickets_priority_check',
      sql`${table.priority} IN ('Low', 'Medium', 'High', 'Urgent')`,
    ),
    labelCheck: check(
      'tickets_label_check',
      sql`${table.label} IN ('Bug', 'Feature', 'Improvement', 'Documentation')`,
    ),
  }),
);

// ─────────────────────────────────────────────────────────────────────────────
// saved_filters
// Named filter presets, private to each user.
// filterConfig stored as JSON string, parsed in filterService.ts.
// ─────────────────────────────────────────────────────────────────────────────
export const savedFilters = sqliteTable(
  'saved_filters',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    /** FK → users.id. CASCADE removes filters when user is deleted. */
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    /** Human-readable label shown in the SavedFiltersList UI component. */
    name: text('name').notNull(),

    /**
     * JSON string. Shape: { state?, priority?, label?, search? }
     * All keys optional; '{}' matches all active tickets.
     * Parsed / serialized in src/services/filterService.ts.
     */
    filterConfig: text('filter_config').notNull().default('{}'),

    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch('now') * 1000)`),

    updatedAt: integer('updated_at')
      .notNull()
      .default(sql`(unixepoch('now') * 1000)`),
  },
  (table) => ({
    userIdIdx: index('saved_filters_user_id_idx').on(table.userId),
  }),
);

// ─────────────────────────────────────────────────────────────────────────────
// Relations — for Drizzle's relational query API (db.query.*)
// ─────────────────────────────────────────────────────────────────────────────
export const usersRelations = relations(users, ({ many }) => ({
  tickets:      many(tickets),
  savedFilters: many(savedFilters),
}));

export const ticketsRelations = relations(tickets, ({ one }) => ({
  creator: one(users, {
    fields:     [tickets.creatorId],
    references: [users.id],
  }),
}));

export const savedFiltersRelations = relations(savedFilters, ({ one }) => ({
  user: one(users, {
    fields:     [savedFilters.userId],
    references: [users.id],
  }),
}));

