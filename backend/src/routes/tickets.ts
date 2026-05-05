import { Router, type Request, type Response } from 'express';
import { and, desc, eq, isNull, like, or, type SQL } from 'drizzle-orm';
import { authenticate, requireAuth } from '../middleware/auth';
import { requireAdmin } from '../middleware/requireAdmin';
import { db } from '../db';
import { tickets, users } from '../db/schema';
import {
  createTicketSchema,
  updateTicketSchema,
  transitionStateSchema,
  listTicketsQuerySchema,
} from '../schemas/ticketSchemas';
import { sendError } from '../lib/errors';

const router = Router();

router.use(authenticate, requireAuth);

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/tickets
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    sendError(res, 401, 'UNAUTHORIZED', 'Authentication required');
    return;
  }

  const parsed = listTicketsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Invalid query parameters',
      parsed.error.errors.map(e => ({ field: String(e.path[0] ?? 'unknown'), message: e.message })));
    return;
  }

  const { state, priority, label, search } = parsed.data;
  const conditions: SQL<unknown>[] = [isNull(tickets.archivedAt)];
  if (state)    conditions.push(eq(tickets.state,    state));
  if (priority) conditions.push(eq(tickets.priority, priority));
  if (label)    conditions.push(eq(tickets.label,    label));
  if (search) {
    const term = `%${search}%`;
    const searchCond = or(like(tickets.title, term), like(tickets.description, term));
    if (searchCond) conditions.push(searchCond);
  }

  try {
    const [rows, userRows] = await Promise.all([
      db.select().from(tickets).where(and(...conditions)).orderBy(desc(tickets.createdAt)),
      db.select({ id: users.id, deactivatedAt: users.deactivatedAt })
        .from(users).where(eq(users.id, req.user.sub)).limit(1),
    ]);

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
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    sendError(res, 401, 'UNAUTHORIZED', 'Authentication required');
    return;
  }

  const parsed = createTicketSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed',
      parsed.error.errors.map(e => ({ field: String(e.path[0] ?? 'unknown'), message: e.message })));
    return;
  }

  const { title, description, priority, label, state } = parsed.data;

  try {
    const [userRow] = await db.select({ deactivatedAt: users.deactivatedAt })
      .from(users).where(eq(users.id, req.user.sub)).limit(1);

    if (!userRow || userRow.deactivatedAt !== null) {
      sendError(res, 401, 'UNAUTHORIZED', 'Account is inactive');
      return;
    }

    const [created] = await db.insert(tickets).values({
      title,
      description: description ?? null,
      priority,
      label,
      state:     state ?? 'Por Hacer',
      creatorId: req.user.sub,
      version:   1,
      updatedAt: Date.now(),
    }).returning();

    res.status(201).json(created);
  } catch (err) {
    console.error('[POST /api/v1/tickets]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/tickets/:id
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const [ticket] = await db.select().from(tickets)
      .where(eq(tickets.id, req.params.id)).limit(1);

    if (!ticket) { sendError(res, 404, 'NOT_FOUND', 'Ticket not found'); return; }
    res.json(ticket);
  } catch (err) {
    console.error('[GET /api/v1/tickets/:id]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/v1/tickets/:id — full update (optimistic concurrency)
// ─────────────────────────────────────────────────────────────────────────────
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const parsed = updateTicketSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed',
      parsed.error.errors.map(e => ({ field: String(e.path[0] ?? 'unknown'), message: e.message })));
    return;
  }

  const { title, description, priority, label, version } = parsed.data;

  try {
    const [existing] = await db.select().from(tickets)
      .where(eq(tickets.id, req.params.id)).limit(1);

    if (!existing) { sendError(res, 404, 'NOT_FOUND', 'Ticket not found'); return; }
    if (existing.archivedAt !== null) { sendError(res, 403, 'FORBIDDEN', 'Cannot edit archived ticket'); return; }

    // Optimistic concurrency: reject stale versions
    if (version < existing.version) {
      sendError(res, 409, 'CONFLICT', 'Ticket was modified by another user. Reload and try again.');
      return;
    }

    const [updated] = await db.update(tickets)
      .set({ title, description: description ?? null, priority, label, version: existing.version + 1, updatedAt: Date.now() })
      .where(eq(tickets.id, req.params.id))
      .returning();

    res.json(updated);
  } catch (err) {
    console.error('[PUT /api/v1/tickets/:id]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/v1/tickets/:id/state — state machine transition
// ─────────────────────────────────────────────────────────────────────────────

const VALID_TRANSITIONS: Record<string, string[]> = {
  'Por Hacer':   ['En Progreso'],
  'En Progreso': ['Por Hacer', 'Review'],
  'Review':      ['En Progreso', 'Bloqueado', 'Listo'],
  'Bloqueado':   ['En Progreso'],
  'Listo':       [],
};

router.patch('/:id/state', async (req: Request, res: Response): Promise<void> => {
  const parsed = transitionStateSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed',
      parsed.error.errors.map(e => ({ field: String(e.path[0] ?? 'unknown'), message: e.message })));
    return;
  }

  const { state: newState } = parsed.data;

  try {
    const [existing] = await db.select().from(tickets)
      .where(eq(tickets.id, req.params.id)).limit(1);

    if (!existing) { sendError(res, 404, 'NOT_FOUND', 'Ticket not found'); return; }
    if (existing.archivedAt !== null) { sendError(res, 403, 'FORBIDDEN', 'Cannot transition archived ticket'); return; }

    const allowed = VALID_TRANSITIONS[existing.state] ?? [];
    if (!allowed.includes(newState)) {
      sendError(res, 422, 'UNPROCESSABLE', `Cannot transition from '${existing.state}' to '${newState}'`);
      return;
    }

    const [updated] = await db.update(tickets)
      .set({ state: newState, version: existing.version + 1, updatedAt: Date.now() })
      .where(eq(tickets.id, req.params.id))
      .returning();

    res.json(updated);
  } catch (err) {
    console.error('[PATCH /api/v1/tickets/:id/state]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/v1/tickets/:id/archive  (admin)
// PATCH /api/v1/tickets/:id/restore  (admin)
// ─────────────────────────────────────────────────────────────────────────────

router.patch('/:id/archive', requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const [existing] = await db.select().from(tickets)
      .where(eq(tickets.id, req.params.id)).limit(1);

    if (!existing) { sendError(res, 404, 'NOT_FOUND', 'Ticket not found'); return; }
    if (existing.archivedAt !== null) { sendError(res, 409, 'CONFLICT', 'Ticket is already archived'); return; }

    const [updated] = await db.update(tickets)
      .set({ archivedAt: Date.now(), updatedAt: Date.now() })
      .where(eq(tickets.id, req.params.id))
      .returning();

    res.json(updated);
  } catch (err) {
    console.error('[PATCH /api/v1/tickets/:id/archive]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

router.patch('/:id/restore', requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const [existing] = await db.select().from(tickets)
      .where(eq(tickets.id, req.params.id)).limit(1);

    if (!existing) { sendError(res, 404, 'NOT_FOUND', 'Ticket not found'); return; }
    if (existing.archivedAt === null) { sendError(res, 409, 'CONFLICT', 'Ticket is not archived'); return; }

    const [updated] = await db.update(tickets)
      .set({ archivedAt: null, updatedAt: Date.now() })
      .where(eq(tickets.id, req.params.id))
      .returning();

    res.json(updated);
  } catch (err) {
    console.error('[PATCH /api/v1/tickets/:id/restore]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

export default router;
