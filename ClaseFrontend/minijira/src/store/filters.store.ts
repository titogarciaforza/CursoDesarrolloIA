import { create } from 'zustand';
import { SavedFilter, FilterConfig } from '../types/filter.types';
import { listFilters, saveFilter, deleteFilter } from '../lib/api';

interface FiltersState {
  savedFilters: SavedFilter[];
  activeFilterId: string | null;
  fetchSavedFilters: () => Promise<void>;
  saveFilter: (name: string, config: FilterConfig) => Promise<void>;
  deleteFilter: (id: string) => Promise<void>;
  setActiveFilterId: (id: string | null) => void;
}

export const useFiltersStore = create<FiltersState>((set) => ({
  savedFilters: [],
  activeFilterId: null,

  fetchSavedFilters: async () => {
    const filters = await listFilters();
    set({ savedFilters: filters });
  },

  saveFilter: async (name, config) => {
    const saved = await saveFilter(name, config);
    set((s) => ({ savedFilters: [...s.savedFilters, saved] }));
  },

  deleteFilter: async (id) => {
    await deleteFilter(id);
    set((s) => ({ savedFilters: s.savedFilters.filter((f) => f.id !== id) }));
  },

  setActiveFilterId: (id) => set({ activeFilterId: id }),
}));
