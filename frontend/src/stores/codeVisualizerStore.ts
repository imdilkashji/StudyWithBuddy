/**
 * FLUX Code Visualizer Zustand Store
 * Manages active code, trace playback stepping, variable inspection, and backend health.
 */

import { create } from 'zustand';
import {
  CodeLanguage,
  TraceResponse,
  TraceEvent,
  BackendHealth,
} from '../types/codeVisualizer';
import { CODE_EXAMPLES } from '../data/codeVisualizerExamples';
import {
  checkBackendHealth,
  executeTrace,
  normalizeLineEndings,
} from '../services/codeVisualizerService';

export type InspectionTab =
  | 'inspector'
  | 'expression'
  | 'loop'
  | 'flow'
  | 'matrix'
  | 'stack'
  | 'explanation'
  | 'console';

interface CodeVisualizerState {
  language: CodeLanguage;
  code: string;
  stdin: string;
  selectedExampleId: string;
  currentStep: number;
  isPlaying: boolean;
  playSpeed: number; // 0.5, 1, 2, 4
  traceResponse: TraceResponse | null;
  isExecuting: boolean;
  isCodeOutdated: boolean;
  backendStatus: BackendHealth['status'];
  activeTab: InspectionTab;
  errorMessage: string | null;
  predictionMode: boolean;
  selectedVarHistory: string | null;

  // Actions
  setLanguage: (lang: CodeLanguage) => void;
  setCode: (code: string) => void;
  setStdin: (stdin: string) => void;
  setActiveTab: (tab: InspectionTab) => void;
  setPlaySpeed: (speed: number) => void;
  loadExample: (exampleId: string) => void;
  runTrace: (customStdin?: string, isContinuing?: boolean) => Promise<void>;
  stepNext: () => void;
  stepPrev: () => void;
  jumpToStep: (step: number) => void;
  resetTrace: () => void;
  togglePlay: () => void;
  stopPlay: () => void;
  checkBackend: () => Promise<void>;
  togglePredictionMode: () => void;
  setSelectedVarHistory: (name: string | null) => void;
}

const DEFAULT_EXAMPLE = CODE_EXAMPLES[0]; // c-palindrome

export const useCodeVisualizerStore = create<CodeVisualizerState>((set, get) => ({
  language: DEFAULT_EXAMPLE.language,
  code: DEFAULT_EXAMPLE.source_code,
  stdin: DEFAULT_EXAMPLE.default_stdin,
  selectedExampleId: DEFAULT_EXAMPLE.id,
  currentStep: 0,
  isPlaying: false,
  playSpeed: 1,
  traceResponse: DEFAULT_EXAMPLE.precomputedTrace || null,
  isExecuting: false,
  isCodeOutdated: false,
  backendStatus: 'checking',
  activeTab: 'inspector',
  errorMessage: null,
  predictionMode: false,
  selectedVarHistory: null,

  togglePredictionMode: () => set((state) => ({ predictionMode: !state.predictionMode })),
  setSelectedVarHistory: (name) => set({ selectedVarHistory: name }),

  setLanguage: (lang) => {
    const current = get();
    if (current.language === lang) return;

    // Pick first example of that language
    const match = CODE_EXAMPLES.find((e) => e.language === lang) || CODE_EXAMPLES[0];
    set({
      language: lang,
      code: match.source_code,
      stdin: match.default_stdin,
      selectedExampleId: match.id,
      traceResponse: match.precomputedTrace || null,
      currentStep: 0,
      isPlaying: false,
      isCodeOutdated: false,
      errorMessage: null,
    });
  },

  setCode: (newCode) => {
    const current = get();
    set({
      code: newCode,
      isCodeOutdated: current.traceResponse !== null,
    });
  },

  setStdin: (newStdin) => {
    set({ stdin: newStdin });
  },

  setActiveTab: (tab) => {
    set({ activeTab: tab });
  },

  setPlaySpeed: (speed) => {
    set({ playSpeed: speed });
  },

  loadExample: (exampleId) => {
    const match = CODE_EXAMPLES.find((e) => e.id === exampleId);
    if (!match) return;

    set({
      selectedExampleId: match.id,
      language: match.language,
      code: match.source_code,
      stdin: match.default_stdin,
      traceResponse: match.precomputedTrace || null,
      currentStep: 0,
      isPlaying: false,
      isCodeOutdated: false,
      errorMessage: null,
    });
  },

  runTrace: async (customStdin?: string, isContinuing = false) => {
    const { language, code } = get();
    const stdinToUse = customStdin !== undefined ? customStdin : get().stdin;
    if (customStdin !== undefined) {
      set({ stdin: customStdin });
    }
    set({ isExecuting: true, isPlaying: false, errorMessage: null });

    try {
      const trace = await executeTrace(language, code, stdinToUse);
      const events = trace.events || [];
      let nextStep = 0;
      if (isContinuing && events.length > 0) {
        nextStep = events.length - 1;
      } else if (trace.status === 'awaiting_input' && events.length > 0) {
        nextStep = events.length - 1;
      }

      set({
        traceResponse: trace,
        currentStep: nextStep,
        isExecuting: false,
        isCodeOutdated: false,
        errorMessage: trace.status === 'failed' ? (trace.stderr || trace.message || 'Execution failed') : null,
      });
    } catch (err: any) {
      set({
        isExecuting: false,
        errorMessage: err?.message || 'Failed to execute trace.',
      });
    }
  },

  stepNext: () => {
    const { currentStep, traceResponse } = get();
    if (!traceResponse || !traceResponse.events.length) return;

    if (currentStep < traceResponse.events.length - 1) {
      set({ currentStep: currentStep + 1 });
    } else {
      set({ isPlaying: false });
    }
  },

  stepPrev: () => {
    const { currentStep } = get();
    if (currentStep > 0) {
      set({ currentStep: currentStep - 1 });
    }
  },

  jumpToStep: (step) => {
    const { traceResponse } = get();
    if (!traceResponse || !traceResponse.events.length) return;
    const clamped = Math.max(0, Math.min(step, traceResponse.events.length - 1));
    set({ currentStep: clamped });
  },

  resetTrace: () => {
    set({ currentStep: 0, isPlaying: false });
  },

  togglePlay: () => {
    const { isPlaying, currentStep, traceResponse } = get();
    if (!traceResponse || !traceResponse.events.length) return;

    if (!isPlaying && currentStep >= traceResponse.events.length - 1) {
      // Loop around to start if at end
      set({ currentStep: 0, isPlaying: true });
    } else {
      set({ isPlaying: !isPlaying });
    }
  },

  stopPlay: () => {
    set({ isPlaying: false });
  },

  checkBackend: async () => {
    set({ backendStatus: 'checking' });
    const res = await checkBackendHealth();
    set({ backendStatus: res.status });
  },
}));
