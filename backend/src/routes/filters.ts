import { Router } from 'express';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// GET    /api/v1/filters       — list own filters
// POST   /api/v1/filters       — create filter
// PUT    /api/v1/filters/:id   — update filter (own only)
// DELETE /api/v1/filters/:id   — delete filter (own only)

// TODO: implement handlers

export default router;
