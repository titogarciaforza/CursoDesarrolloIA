import axiosInstance from './axiosInstance';
import { User } from '../types/user.types';

export const usersApi = {
  list: (activeOnly = false) =>
    axiosInstance.get<User[]>('/users', { params: activeOnly ? { active: true } : undefined }).then((r) => r.data),

  activate: (id: number) =>
    axiosInstance.patch<User>(`/users/${id}/activate`).then((r) => r.data),

  deactivate: (id: number) =>
    axiosInstance.patch<User>(`/users/${id}/deactivate`).then((r) => r.data),

  resetPassword: (id: number) =>
    axiosInstance.post(`/users/${id}/reset-password`).then((r) => r.data),
};
