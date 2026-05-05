import axiosInstance from './axiosInstance';
import { SavedFilter, FilterConfig } from '../types/filter.types';

export const filtersApi = {
  list: () =>
    axiosInstance.get<SavedFilter[]>('/filters').then((r) => r.data),

  save: (name: string, filterConfig: FilterConfig) =>
    axiosInstance.post<SavedFilter>('/filters', { name, filterConfig }).then((r) => r.data),

  remove: (id: string) =>
    axiosInstance.delete(`/filters/${id}`).then((r) => r.data),
};
