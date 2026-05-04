import { Router } from 'express';
import { authenticate } from '../middleware/auth';

const router = Router();

// POST /api/v1/auth/register  — create account (open)
// POST /api/v1/auth/login     — get JWT
// GET  /api/v1/auth/me        — current user profile (protected)

// TODO: implement handlers

export default router;
