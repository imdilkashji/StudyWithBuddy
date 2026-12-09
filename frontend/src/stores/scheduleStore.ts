import { create } from 'zustand';
import type { StudyBlock, SchedulePreferences } from '../types';

interface ScheduleState {
  blocks: StudyBlock[];
  preferences: SchedulePreferences | null;
  selectedDate: string;
  setBlocks: (blocks: StudyBlock[]) => void;
  addBlock: (block: StudyBlock) => void;
  updateBlock: (id: string, patch: Partial<StudyBlock>) => void;
  removeBlock: (id: string) => void;
  setPreferences: (prefs: SchedulePreferences) => void;
  setSelectedDate: (date: string) => void;
}

export const useScheduleStore = create<ScheduleState>((set) => ({
  blocks: [],
  preferences: null,
  selectedDate: new Date().toISOString().split('T')[0]!,
  setBlocks: (blocks) => set({ blocks }),
  addBlock: (block) => set((s) => ({ blocks: [...s.blocks, block] })),
  updateBlock: (id, patch) =>
    set((s) => ({
      blocks: s.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    })),
  removeBlock: (id) => set((s) => ({ blocks: s.blocks.filter((b) => b.id !== id) })),
  setPreferences: (preferences) => set({ preferences }),
  setSelectedDate: (selectedDate) => set({ selectedDate }),
}));
