import axiosInstance from './axiosInstance';
import { DashboardMetrics } from '../types/dashboard.types';

export const dashboardApi = {
  getMetrics: () =>
    axiosInstance.get<DashboardMetrics>('/dashboard/metrics').then((r) => r.data),
};
