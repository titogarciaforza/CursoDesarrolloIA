import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/requireAdmin';

const router = Router();

router.use(authenticate, requireAdmin);

// GET   /api/v1/users                    — list all users (admin)
// GET   /api/v1/users/:id               — get one (admin)
// PATCH /api/v1/users/:id/deactivate    — soft-delete user (admin)
// PATCH /api/v1/users/:id/activate      — undo soft-delete (admin)

// TODO: implement handlers

export default router;
