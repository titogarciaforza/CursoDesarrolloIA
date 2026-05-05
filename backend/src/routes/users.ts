import { Router, type Request, type Response } from 'express';
import { desc } from 'drizzle-orm';
import { authenticate, requireAuth } from '../middleware/auth';
import { requireAdmin } from '../middleware/requireAdmin';
import { db } from '../db';
import { users } from '../db/schema';
import { sendError } from '../lib/errors';

const router = Router();

router.use(authenticate, requireAdmin);

// GET /api/v1/users — list all users (admin only)
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const rows = await db.select({
      id:           users.id,
      name:         users.name,
      email:        users.email,
      role:         users.role,
      deactivatedAt: users.deactivatedAt,
      createdAt:    users.createdAt,
      updatedAt:    users.updatedAt,
    }).from(users).orderBy(desc(users.createdAt));

    res.json(rows);
  } catch (err) {
    console.error('[GET /api/v1/users]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

export default router;
