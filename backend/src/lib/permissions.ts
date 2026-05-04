import type { UserRole } from '../types';

export const isAdmin = (role: UserRole): boolean =>
  role === 'admin';

export const canModifyTicket = (
  requesterId: string,
  creatorId: string,
  role: UserRole,
): boolean => requesterId === creatorId || isAdmin(role);

export const canChangeState = (
  requesterId: string,
  creatorId: string,
  role: UserRole,
): boolean => requesterId === creatorId || isAdmin(role);
