import { UserRole } from './user.types';

/** Payload del JWT emitido por el backend (alineado con api-contract.md). */
export interface AuthTokenPayload {
  sub:   string;   // userId UUID
  email: string;
  role:  UserRole;
  exp:   number;
}

export interface LoginPayload {
  email:    string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user:  import('./user.types').User;
}
