import { create } from 'zustand';
import type { PortalTab } from '../types/inventory';

export type PortalTheme = 'dark' | 'light';

const THEME_STORAGE_KEY = 'coresync_demo_theme';

function readInitialTheme(): PortalTheme {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(THEME_STORAGE_KEY) === 'light'
      ? 'light'
      : 'dark';
  } catch {
    return 'dark';
  }
}

interface UiState {
  theme: PortalTheme;
  activeTab: PortalTab;
  mobileNavOpen: boolean;
  setTheme: (theme: PortalTheme) => void;
  toggleTheme: () => void;
  setActiveTab: (tab: PortalTab) => void;
  setMobileNavOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  theme: readInitialTheme(),
  activeTab: 'chest_models',
  mobileNavOpen: false,
  setTheme: (theme) => set({ theme }),
  toggleTheme: () =>
    set((state) => ({
      theme: state.theme === 'dark' ? 'light' : 'dark',
    })),
  setActiveTab: (activeTab) => set({ activeTab }),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
}));
