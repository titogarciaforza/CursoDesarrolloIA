import { create } from 'zustand';
import { User } from '../types/user.types';
import { AuthTokenPayload } from '../types/auth.types';
import { authApi } from '../api/auth.api';

interface AuthState {
  token: string | null;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hydrate: () => void;
}

function decodeToken(token: string): AuthTokenPayload | null {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload)) as AuthTokenPayload;
  } catch {
    return null;
  }
}

function isTokenExpired(token: string): boolean {
  const decoded = decodeToken(token);
  if (!decoded) return true;
  return decoded.exp * 1000 < Date.now();
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,

  hydrate: () => {
    const stored = localStorage.getItem('minijira_token');
    if (!stored || isTokenExpired(stored)) {
      localStorage.removeItem('minijira_token');
      return;
    }
    // Restore token immediately so axios interceptor sends it on the /me call
    set({ token: stored });
    authApi.me()
      .then((user) => set({ user }))
      .catch(() => {
        // Token is invalid or user deactivated — force re-login
        localStorage.removeItem('minijira_token');
        set({ token: null, user: null });
      });
  },

  login: async (email, password) => {
    const { token, user } = await authApi.login({ email, password });
    localStorage.setItem('minijira_token', token);
    set({ token, user });
  },

  logout: () => {
    localStorage.removeItem('minijira_token');
    set({ token: null, user: null });
  },
}));
