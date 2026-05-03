import { UserRole } from './user.types';

export interface AuthTokenPayload {
  userId: number;
  email: string;
  role: UserRole;
  exp: number;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: import('./user.types').User;
}
