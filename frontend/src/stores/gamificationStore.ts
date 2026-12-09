import { create } from 'zustand';
import type { GamificationState } from '../types';

const defaultState: GamificationState = {
  xp: 120,
  level: 3,
  streak: 3,
  longestStreak: 7,
  achievements: ['7-day Streak', 'Focus Pro', 'Algebra Ace'],
};

interface GamificationStore extends GamificationState {
  setState: (state: Partial<GamificationState>) => void;
  addXp: (amount: number) => void;
}

export const useGamificationStore = create<GamificationStore>((set, get) => ({
  ...defaultState,
  setState: (patch) => set(patch),
  addXp: (amount) => {
    const { xp, level } = get();
    const newXp = xp + amount;
    const xpPerLevel = 200;
    const newLevel = Math.floor(newXp / xpPerLevel) + 1;
    set({ xp: newXp, level: newLevel > level ? newLevel : level });
  },
}));
