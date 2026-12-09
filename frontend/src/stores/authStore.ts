import { create } from 'zustand';
import { User } from 'firebase/auth';
import type { UserProfile } from '../types';

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  reset: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  loading: true,
  setUser: (user) => set({ user }),
  setProfile: (profile) =>
    set({
      profile: profile
        ? {
            ...profile,
            colorTheme: profile.colorTheme || 'bright_notebook',
            colorMode: 'light', // Guarantee the bright, cool, rich stationery aesthetic across the app
          }
        : null,
    }),
  setLoading: (loading) => set({ loading }),
  reset: () => set({ user: null, profile: null, loading: false }),
}));
