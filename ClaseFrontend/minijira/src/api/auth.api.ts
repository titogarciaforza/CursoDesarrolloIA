import axiosInstance from './axiosInstance';
import { LoginPayload, LoginResponse } from '../types/auth.types';

export const authApi = {
  login: (payload: LoginPayload) =>
    axiosInstance.post<LoginResponse>('/auth/login', payload).then((r) => r.data),
};
