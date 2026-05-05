import axiosInstance from './axiosInstance';
import { LoginPayload, LoginResponse } from '../types/auth.types';
import type { User } from '../types/user.types';

export const authApi = {
  login: (payload: LoginPayload) =>
    axiosInstance.post<LoginResponse>('/auth/login', payload).then((r) => r.data),

  me: () =>
    axiosInstance.get<User>('/auth/me').then((r) => r.data),
};
