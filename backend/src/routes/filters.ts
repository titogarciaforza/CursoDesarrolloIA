import { Router, type Request, type Response } from 'express';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { authenticate, requireAuth } from '../middleware/auth';
import { db } from '../db';
import { savedFilters } from '../db/schema';
import { sendError } from '../lib/errors';

const router = Router();

router.use(authenticate, requireAuth);

const filterBodySchema = z.object({
  name: z.string().min(1).max(100),
  filterConfig: z.record(z.unknown()).default({}),
});

// GET /api/v1/filters — list own filters
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const rows = await db.select().from(savedFilters)
      .where(eq(savedFilters.userId, req.user!.sub))
      .orderBy(desc(savedFilters.createdAt));

    const parsed = rows.map((r) => ({
      ...r,
      filterConfig: JSON.parse(r.filterConfig as unknown as string),
    }));
    res.json(parsed);
  } catch (err) {
    console.error('[GET /api/v1/filters]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

// POST /api/v1/filters — create filter
router.post('/', async (req: Request, res: Response): Promise<void> => {
  const parsed = filterBodySchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed',
      parsed.error.errors.map(e => ({ field: String(e.path[0] ?? 'unknown'), message: e.message })));
    return;
  }

  try {
    const [created] = await db.insert(savedFilters).values({
      userId:       req.user!.sub,
      name:         parsed.data.name,
      filterConfig: JSON.stringify(parsed.data.filterConfig),
      updatedAt:    Date.now(),
    }).returning();

    res.status(201).json({ ...created, filterConfig: JSON.parse(created.filterConfig as unknown as string) });
  } catch (err) {
    console.error('[POST /api/v1/filters]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

// PUT /api/v1/filters/:id — update own filter
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const parsed = filterBodySchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed',
      parsed.error.errors.map(e => ({ field: String(e.path[0] ?? 'unknown'), message: e.message })));
    return;
  }

  try {
    const [existing] = await db.select().from(savedFilters)
      .where(and(eq(savedFilters.id, req.params.id), eq(savedFilters.userId, req.user!.sub))).limit(1);

    if (!existing) { sendError(res, 404, 'NOT_FOUND', 'Filter not found'); return; }

    const [updated] = await db.update(savedFilters)
      .set({ name: parsed.data.name, filterConfig: JSON.stringify(parsed.data.filterConfig), updatedAt: Date.now() })
      .where(eq(savedFilters.id, req.params.id))
      .returning();

    res.json({ ...updated, filterConfig: JSON.parse(updated.filterConfig as unknown as string) });
  } catch (err) {
    console.error('[PUT /api/v1/filters/:id]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

// DELETE /api/v1/filters/:id — delete own filter
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const [existing] = await db.select().from(savedFilters)
      .where(and(eq(savedFilters.id, req.params.id), eq(savedFilters.userId, req.user!.sub))).limit(1);

    if (!existing) { sendError(res, 404, 'NOT_FOUND', 'Filter not found'); return; }

    await db.delete(savedFilters).where(eq(savedFilters.id, req.params.id));
    res.status(204).send();
  } catch (err) {
    console.error('[DELETE /api/v1/filters/:id]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

export default router;
