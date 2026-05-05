import { User, UserRole } from '../types/user.types';
import { Ticket } from '../types/ticket.types';

export function canEditTicket(user: User, ticket: Ticket): boolean {
  if (user.role === 'admin') return true;
  return ticket.creatorId === user.id;
}

export function canChangeState(user: User, ticket: Ticket): boolean {
  if (user.role === 'admin') return true;
  return ticket.creatorId === user.id;
}

export function canArchiveTicket(user: User): boolean {
  return user.role === 'admin';
}

export function canEditAssignee(user: User, ticket: Ticket): boolean {
  if (user.role === 'admin') return true;
  return ticket.creatorId === user.id;
}

export function isAdmin(role: UserRole): boolean {
  return role === 'admin';
}
