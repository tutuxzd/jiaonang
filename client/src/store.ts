import { create } from 'zustand';
import { auth as authApi, setToken, clearToken } from './api';

interface User {
  id: string;
  phone: string | null;
  nickname: string;
  avatarUrl: string | null;
}

interface AppState {
  user: User | null;
  isLoading: boolean;
  currentTab: 'today' | 'museum' | 'lab';

  loginAsGuest: () => Promise<void>;
  logout: () => void;
  setTab: (tab: 'today' | 'museum' | 'lab') => void;
  checkAuth: () => Promise<boolean>;
}

export const useStore = create<AppState>((set) => ({
  user: null,
  isLoading: true,
  currentTab: 'today',

  loginAsGuest: async () => {
    const data = await authApi.guest();
    setToken(data.token);
    set({ user: data.user, isLoading: false });
  },

  logout: () => {
    clearToken();
    set({ user: null });
  },

  setTab: (tab) => set({ currentTab: tab }),

  checkAuth: async () => {
    try {
      const user = await authApi.me();
      set({ user, isLoading: false });
      return true;
    } catch {
      set({ isLoading: false });
      return false;
    }
  },
}));
