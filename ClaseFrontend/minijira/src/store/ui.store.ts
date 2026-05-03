import { create } from 'zustand';

type ActiveView = 'kanban' | 'list';

interface UiState {
  activeView: ActiveView;
  sidebarOpen: boolean;
  toggleView: () => void;
  setView: (view: ActiveView) => void;
  toggleSidebar: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  activeView: 'kanban',
  sidebarOpen: true,

  toggleView: () =>
    set((s) => ({ activeView: s.activeView === 'kanban' ? 'list' : 'kanban' })),

  setView: (view) => set({ activeView: view }),

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
}));
