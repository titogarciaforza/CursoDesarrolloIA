import { create } from 'zustand';
import { SavedFilter, FilterConfig } from '../types/filter.types';
import { filtersApi } from '../api/filters.api';

interface FiltersState {
  savedFilters: SavedFilter[];
  activeFilterId: number | null;
  fetchSavedFilters: () => Promise<void>;
  saveFilter: (name: string, config: FilterConfig) => Promise<void>;
  deleteFilter: (id: number) => Promise<void>;
  setActiveFilterId: (id: number | null) => void;
}

export const useFiltersStore = create<FiltersState>((set) => ({
  savedFilters: [],
  activeFilterId: null,

  fetchSavedFilters: async () => {
    const filters = await filtersApi.list();
    set({ savedFilters: filters });
  },

  saveFilter: async (name, config) => {
    const saved = await filtersApi.save(name, config);
    set((s) => ({ savedFilters: [...s.savedFilters, saved] }));
  },

  deleteFilter: async (id) => {
    await filtersApi.remove(id);
    set((s) => ({ savedFilters: s.savedFilters.filter((f) => f.id !== id) }));
  },

  setActiveFilterId: (id) => set({ activeFilterId: id }),
}));
