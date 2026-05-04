import { Router, type Request, type Response } from 'express';
import { and, desc, eq, isNull, like, or, type SQL } from 'drizzle-orm';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/requireAdmin';
import { db } from '../db';
import { tickets, users } from '../db/schema';
import {
  createTicketSchema,
  listTicketsQuerySchema,
} from '../schemas/ticketSchemas';
import { sendError } from '../lib/errors';

const router = Router();

router.use(authenticate);

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/tickets
// List active (non-archived) tickets. Supports filters: state, priority,
// label, search (LIKE on title + description).
//
// Promise.all: the user-active verification and the ticket query are
// independent reads — both fire simultaneously so neither waits on the other.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    sendError(res, 401, 'UNAUTHORIZED', 'Authentication required');
    return;
  }

  const parsed = listTicketsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'Invalid query parameters',
      parsed.error.errors.map(e => ({
        field: String(e.path[0] ?? 'unknown'),
        message: e.message,
      })),
    );
    return;
  }

  const { state, priority, label, search } = parsed.data;

  // Start with the mandatory active-ticket filter, then append optional ones.
  const conditions: SQL<unknown>[] = [isNull(tickets.archivedAt)];
  if (state)    conditions.push(eq(tickets.state,    state));
  if (priority) conditions.push(eq(tickets.priority, priority));
  if (label)    conditions.push(eq(tickets.label,    label));
  if (search) {
    const term = `%${search}%`;
    // description may be NULL; SQLite LIKE on NULL returns NULL (not matched) — correct behaviour.
    const searchCond = or(like(tickets.title, term), like(tickets.description, term));
    if (searchCond) conditions.push(searchCond);
  }

  try {
    // Two independent DB reads — fire in parallel, await both results together.
    const [rows, userRows] = await Promise.all([
      db
        .select()
        .from(tickets)
        .where(and(...conditions))
        .orderBy(desc(tickets.createdAt)),

      db
        .select({ id: users.id, deactivatedAt: users.deactivatedAt })
        .from(users)
        .where(eq(users.id, req.user.sub))
        .limit(1),
    ]);

    // JWT can outlive the user's active status — reject stale tokens.
    if (!userRows[0] || userRows[0].deactivatedAt !== null) {
      sendError(res, 401, 'UNAUTHORIZED', 'Account is inactive');
      return;
    }

    res.json(rows);
  } catch (err) {
    console.error('[GET /api/v1/tickets]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/tickets
// Create a new ticket. creatorId is taken from the JWT — never from the body.
//
// Sequential by design: the user-active check MUST complete before the INSERT
// is committed. Writing before validating the actor would create orphan data.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    sendError(res, 401, 'UNAUTHORIZED', 'Authentication required');
    return;
  }

  const parsed = createTicketSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'Validation failed',
      parsed.error.errors.map(e => ({
        field: String(e.path[0] ?? 'unknown'),
        message: e.message,
      })),
    );
    return;
  }

  const { title, description, priority, label, state } = parsed.data;

  try {
    // 1 — Verify the token's owner is still an active account.
    const [userRow] = await db
      .select({ deactivatedAt: users.deactivatedAt })
      .from(users)
      .where(eq(users.id, req.user.sub))
      .limit(1);

    if (!userRow || userRow.deactivatedAt !== null) {
      sendError(res, 401, 'UNAUTHORIZED', 'Account is inactive');
      return;
    }

    // 2 — Insert and return the created row in a single round-trip.
    const [created] = await db
      .insert(tickets)
      .values({
        title,
        description: description ?? null,
        priority,
        label,
        state:     state ?? 'Por Hacer',
        creatorId: req.user.sub,
        version:   1,
        updatedAt: Date.now(),
      })
      .returning();

    res.status(201).json(created);
  } catch (err) {
    console.error('[POST /api/v1/tickets]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

// GET    /api/v1/tickets/archived      — list archived (admin)
// GET    /api/v1/tickets/:id           — get one
// PUT    /api/v1/tickets/:id           — full update (optimistic concurrency via version)
// PATCH  /api/v1/tickets/:id/state     — state machine transition
// PATCH  /api/v1/tickets/:id/archive   — soft-delete (admin)
// PATCH  /api/v1/tickets/:id/restore   — undo soft-delete (admin)
// TODO: implement remaining handlers

export default router;
