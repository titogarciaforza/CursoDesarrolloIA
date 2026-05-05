import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Router, type Request, type Response } from 'express';
import { eq } from 'drizzle-orm';
import { authenticate } from '../middleware/auth';
import { db } from '../db';
import { users } from '../db/schema';
import { loginSchema, registerSchema } from '../schemas/authSchemas';
import { sendError } from '../lib/errors';

const router = Router();

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/register  🔜  (pendiente)
// POST /api/v1/auth/login     ✅
// GET  /api/v1/auth/me        🔜  (pendiente)
// ─────────────────────────────────────────────────────────────────────────────

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed',
      parsed.error.errors.map(e => ({ field: String(e.path[0] ?? 'unknown'), message: e.message })));
    return;
  }

  const { name, email, password } = parsed.data;

  try {
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      sendError(res, 409, 'CONFLICT', 'Email already registered');
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [created] = await db.insert(users).values({
      name,
      email,
      passwordHash,
      role: 'normal',
      updatedAt: Date.now(),
    }).returning({ id: users.id, name: users.name, email: users.email, role: users.role, createdAt: users.createdAt, updatedAt: users.updatedAt, deactivatedAt: users.deactivatedAt });

    res.status(201).json(created);
  } catch (err) {
    console.error('[POST /api/v1/auth/register]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed',
      parsed.error.errors.map(e => ({ field: String(e.path[0] ?? 'unknown'), message: e.message })));
    return;
  }

  const { email, password } = parsed.data;

  try {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user) {
      sendError(res, 401, 'UNAUTHORIZED', 'Invalid credentials');
      return;
    }

    if (user.deactivatedAt !== null) {
      sendError(res, 403, 'FORBIDDEN', 'Account is deactivated');
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      sendError(res, 401, 'UNAUTHORIZED', 'Invalid credentials');
      return;
    }

    const secret = process.env.JWT_SECRET ?? 'minijira_dev_secret_2026';
    const token  = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      secret,
      { expiresIn: '24h' },
    );

    const { passwordHash: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    console.error('[POST /api/v1/auth/login]', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }
});

// GET /api/v1/auth/me — TODO
router.get('/me', authenticate, (req: Request, res: Response): void => {
  if (!req.user) { sendError(res, 401, 'UNAUTHORIZED', 'Authentication required'); return; }
  const { sub } = req.user;

  db.select({
    id:          users.id,
    name:        users.name,
    email:       users.email,
    role:        users.role,
    deactivatedAt: users.deactivatedAt,
    createdAt:   users.createdAt,
    updatedAt:   users.updatedAt,
  })
    .from(users)
    .where(eq(users.id, sub))
    .limit(1)
    .then(([user]) => {
      if (!user) { sendError(res, 404, 'NOT_FOUND', 'User not found'); return; }
      if (user.deactivatedAt !== null) { sendError(res, 403, 'FORBIDDEN', 'Account is deactivated'); return; }
      res.json(user);
    })
    .catch((err) => {
      console.error('[GET /api/v1/auth/me]', err);
      sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
    });
});

export default router;
