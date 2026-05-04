import { Router } from 'express';
import authRouter from './auth';
import ticketsRouter from './tickets';
import usersRouter from './users';
import filtersRouter from './filters';

export const router = Router();

router.use('/auth', authRouter);
router.use('/tickets', ticketsRouter);
router.use('/users', usersRouter);
router.use('/filters', filtersRouter);
