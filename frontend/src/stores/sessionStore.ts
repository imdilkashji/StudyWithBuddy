import { create } from 'zustand';
import type { StudySession, SessionQuestion } from '../types';

interface SessionState {
  session: StudySession | null;
  selectedAnswer: number | null;
  markedForReview: boolean;
  notes: string;
  hintVisible: boolean;
  timerSeconds: number;
  setSession: (session: StudySession | null) => void;
  selectAnswer: (index: number | null) => void;
  toggleReview: () => void;
  setNotes: (notes: string) => void;
  setHintVisible: (v: boolean) => void;
  tickTimer: () => void;
  setTimer: (seconds: number) => void;
  submitAnswer: () => { correct: boolean };
  nextQuestion: () => boolean;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  session: null,
  selectedAnswer: null,
  markedForReview: false,
  hintVisible: false,
  notes: '',
  timerSeconds: 40 * 60,
  setSession: (session) =>
    set({
      session,
      selectedAnswer: null,
      markedForReview: false,
      hintVisible: false,
      timerSeconds: 40 * 60,
    }),
  selectAnswer: (selectedAnswer) => set({ selectedAnswer }),
  toggleReview: () => set((s) => ({ markedForReview: !s.markedForReview })),
  setNotes: (notes) => set({ notes }),
  setHintVisible: (hintVisible) => set({ hintVisible }),
  tickTimer: () => set((s) => ({ timerSeconds: Math.max(0, s.timerSeconds - 1) })),
  setTimer: (timerSeconds) => set({ timerSeconds }),
  submitAnswer: () => {
    const { session, selectedAnswer } = get();
    if (!session || selectedAnswer === null) return { correct: false };
    const q = session.questions[session.currentIndex];
    const correct = q?.correctIndex === selectedAnswer;
    return { correct };
  },
  nextQuestion: () => {
    const { session } = get();
    if (!session) return false;
    const next = session.currentIndex + 1;
    if (next >= session.questions.length) return false;
    set({
      session: { ...session, currentIndex: next },
      selectedAnswer: null,
      markedForReview: false,
      hintVisible: false,
    });
    return true;
  },
}));
