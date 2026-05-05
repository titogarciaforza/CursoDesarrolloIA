export type UserRole = 'normal' | 'admin';

export interface User {
  id:         string;   // UUID
  email:      string;
  name:       string;
  role:       UserRole;
  active:     boolean;
  lastLogin:  string | null;
  createdAt:  string;
  updatedAt:  string;
}
