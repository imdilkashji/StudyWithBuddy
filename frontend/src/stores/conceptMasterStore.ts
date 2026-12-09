import { create } from 'zustand';
import type {
  ConceptMasterSession,
  ConceptMasterQuestion,
  QuestionAttempt,
  MasteryStage,
  MasteryLevel,
  MicroLesson,
  MaterialExtractionResult,
} from '../types/conceptMaster';
import {
  generateNextConceptQuestion,
  generateConceptExplanation,
  generateMicroLessonIntervention,
  saveSessionToFirestore,
  fetchActiveSessionFromFirestore,
  fetchUserSessionsFromFirestore,
} from '../services/conceptMasterService';
import { evaluateStudentAnswer, type EvaluationResult } from '../conceptMaster/answerEvaluator';
import { calculateNextStage, shouldTriggerMicroLesson, STAGE_ASSISTANCE_MATRIX } from '../conceptMaster/progressionEngine';
import { calculateMasteryScores, checkMasteryCompletion } from '../conceptMaster/masteryCalculator';
import { extractContentFromMaterial } from '../conceptMaster/materialExtractor';
import type { UserProfile } from '../types';

interface ConceptMasterState {
  activeSession: ConceptMasterSession | null;
  activeView: 'setup' | 'learning' | 'dashboard';
  loading: boolean;
  loadingMessage: string;
  userAnswer: string;
  currentEvaluation: EvaluationResult | null;
  hintLevelRequested: number; // 0 to 4
  formulaVisible: boolean;
  uploadedFiles: { name: string; mimeType: string; data: string }[];
  extractionResult: MaterialExtractionResult | null;
  recentSessions: ConceptMasterSession[];
  
  // Actions
  setView: (view: 'setup' | 'learning' | 'dashboard') => void;
  setUserAnswer: (ans: string) => void;
  toggleFormula: () => void;
  requestNextHint: () => void;
  addUploadedFile: (file: { name: string; mimeType: string; data: string }) => void;
  clearUploadedFiles: () => void;
  
  startJourney: (
    subject: string,
    topic: string,
    opts: {
      userId: string;
      profile?: Partial<UserProfile>;
      startFromFundamentals?: boolean;
    }
  ) => Promise<void>;
  
  submitAnswer: (profile?: Partial<UserProfile>) => Promise<void>;
  nextQuestion: (profile?: Partial<UserProfile>) => Promise<void>;
  completeMicroLesson: (profile?: Partial<UserProfile>) => Promise<void>;
  resumeSession: (session: ConceptMasterSession) => void;
  loadUserSessions: (userId: string) => Promise<void>;
  resetJourney: () => void;
}

export const useConceptMasterStore = create<ConceptMasterState>((set, get) => ({
  activeSession: null,
  activeView: 'setup',
  loading: false,
  loadingMessage: '',
  userAnswer: '',
  currentEvaluation: null,
  hintLevelRequested: 0,
  formulaVisible: false,
  uploadedFiles: [],
  extractionResult: null,
  recentSessions: [],

  setView: (view) => set({ activeView: view }),
  setUserAnswer: (ans) => set({ userAnswer: ans }),
  toggleFormula: () => set((state) => ({ formulaVisible: !state.formulaVisible })),
  
  requestNextHint: () =>
    set((state) => {
      const activeQ = state.activeSession?.activeQuestion;
      const maxAvailable = activeQ?.hints?.length || 4;
      const currentPolicyMax = state.activeSession
        ? STAGE_ASSISTANCE_MATRIX[state.activeSession.currentStage].maxHints
        : 4;
      const cap = Math.min(maxAvailable, currentPolicyMax);
      const nextLevel = Math.min(state.hintLevelRequested + 1, cap);
      return { hintLevelRequested: nextLevel };
    }),

  addUploadedFile: (file) =>
    set((state) => ({ uploadedFiles: [...state.uploadedFiles, file] })),

  clearUploadedFiles: () => set({ uploadedFiles: [], extractionResult: null }),

  startJourney: async (subject, topic, opts) => {
    set({ loading: true, loadingMessage: `Buddy is preparing your ${topic} mastery journey...` });
    try {
      const { uploadedFiles } = get();
      let extraction: MaterialExtractionResult | null = null;
      let initialQuestions: ConceptMasterQuestion[] = [];

      // If materials uploaded, extract content
      if (uploadedFiles.length > 0) {
        set({ loadingMessage: `Analyzing uploaded study materials...` });
        extraction = await extractContentFromMaterial(
          uploadedFiles.map((f) => ({ mimeType: f.mimeType, data: f.data })),
          topic
        );
        initialQuestions = extraction.sourceQuestions;
      }

      const startStage: MasteryStage = opts.startFromFundamentals ? 'FOUNDATION' : 'BASIC';
      const startLevel: MasteryLevel = opts.startFromFundamentals ? 1 : 2;

      set({ loadingMessage: `Generating Level ${startLevel} initial challenge...` });
      const firstQuestion = initialQuestions.length > 0
        ? initialQuestions[0]
        : await generateNextConceptQuestion(subject, topic, startLevel, startStage, opts.profile);

      const newSession: ConceptMasterSession = {
        id: `cm_session_${Date.now()}`,
        userId: opts.userId,
        subject,
        topic,
        targetExam: opts.profile?.examTargetMode || 'Board Exams',
        currentStage: startStage,
        currentLevel: startLevel,
        currentQuestionIndex: 0,
        activeQuestion: firstQuestion,
        extractedQuestions: initialQuestions,
        history: [],
        masteryScores: {
          conceptUnderstanding: opts.startFromFundamentals ? 20 : 50,
          problemSolving: 20,
          independentSolving: 0,
          advancedPerformance: 0,
          consistency: 50,
          overallScore: opts.startFromFundamentals ? 20 : 35,
        },
        microLessonActive: false,
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await saveSessionToFirestore(newSession);

      set({
        activeSession: newSession,
        activeView: 'learning',
        extractionResult: extraction,
        userAnswer: '',
        currentEvaluation: null,
        hintLevelRequested: 0,
        formulaVisible: STAGE_ASSISTANCE_MATRIX[startStage].formulaMode === 'visible',
      });
    } catch (err) {
      console.error('Failed to start Concept Master journey:', err);
    } finally {
      set({ loading: false, loadingMessage: '' });
    }
  },

  submitAnswer: async (profile) => {
    const { activeSession, userAnswer, hintLevelRequested, formulaVisible } = get();
    if (!activeSession || !activeSession.activeQuestion || !userAnswer.trim()) return;

    set({ loading: true, loadingMessage: 'Evaluating your solution...' });
    try {
      const q = activeSession.activeQuestion;
      const evalResult = await evaluateStudentAnswer(q, userAnswer);

      const attempt: QuestionAttempt = {
        id: `att_${Date.now()}`,
        questionId: q.id,
        questionText: q.text,
        difficultyLevel: q.difficultyLevel,
        userAnswer: userAnswer.trim(),
        isCorrect: evalResult.isCorrect,
        timeSpentSeconds: 45, // session timer delta
        hintsUsedCount: hintLevelRequested,
        highestHintLevelUsed: hintLevelRequested,
        formulaRequested: formulaVisible,
        detectedMistakeCategory: evalResult.detectedMistakeCategory,
        feedbackReasoning: evalResult.feedbackReasoning,
        timestamp: new Date().toISOString(),
      };

      const updatedHistory = [...activeSession.history, attempt];

      // Progression calculation
      const { nextStage, nextLevel, stageChanged } = calculateNextStage(
        activeSession.currentStage,
        activeSession.currentLevel,
        updatedHistory
      );

      // Mastery scores recalculation
      const updatedScores = calculateMasteryScores(updatedHistory);
      const isComplete = checkMasteryCompletion({
        ...activeSession,
        history: updatedHistory,
        masteryScores: updatedScores,
      });

      // Check micro-lesson trigger if incorrect
      let microLesson: MicroLesson | undefined = undefined;
      let microActive = false;

      if (!evalResult.isCorrect) {
        const microCheck = shouldTriggerMicroLesson(updatedHistory);
        if (microCheck.trigger && microCheck.mistakeCategory) {
          set({ loadingMessage: 'Generating targeted micro-lesson intervention...' });
          microLesson = await generateMicroLessonIntervention(
            activeSession.subject,
            activeSession.topic,
            microCheck.mistakeCategory,
            profile
          );
          microActive = true;
        }
      }

      const updatedSession: ConceptMasterSession = {
        ...activeSession,
        currentStage: nextStage,
        currentLevel: nextLevel,
        history: updatedHistory,
        masteryScores: updatedScores,
        microLessonActive: microActive,
        activeMicroLesson: microLesson,
        completed: isComplete,
        updatedAt: new Date().toISOString(),
      };

      await saveSessionToFirestore(updatedSession);

      set({
        activeSession: updatedSession,
        currentEvaluation: evalResult,
        formulaVisible: STAGE_ASSISTANCE_MATRIX[nextStage].formulaMode === 'visible',
      });
    } catch (err) {
      console.error('Failed to submit answer:', err);
    } finally {
      set({ loading: false, loadingMessage: '' });
    }
  },

  nextQuestion: async (profile) => {
    const { activeSession } = get();
    if (!activeSession) return;

    set({ loading: true, loadingMessage: 'Preparing your next practice question...' });
    try {
      const nextIndex = activeSession.currentQuestionIndex + 1;
      let nextQ: ConceptMasterQuestion;

      // Use extracted question if available, else generate adaptive AI question
      if (activeSession.extractedQuestions && nextIndex < activeSession.extractedQuestions.length) {
        nextQ = activeSession.extractedQuestions[nextIndex];
      } else {
        nextQ = await generateNextConceptQuestion(
          activeSession.subject,
          activeSession.topic,
          activeSession.currentLevel,
          activeSession.currentStage,
          profile
        );
      }

      const updatedSession: ConceptMasterSession = {
        ...activeSession,
        currentQuestionIndex: nextIndex,
        activeQuestion: nextQ,
        updatedAt: new Date().toISOString(),
      };

      await saveSessionToFirestore(updatedSession);

      set({
        activeSession: updatedSession,
        userAnswer: '',
        currentEvaluation: null,
        hintLevelRequested: 0,
        formulaVisible: STAGE_ASSISTANCE_MATRIX[updatedSession.currentStage].formulaMode === 'visible',
      });
    } catch (err) {
      console.error('Failed to fetch next question:', err);
    } finally {
      set({ loading: false, loadingMessage: '' });
    }
  },

  completeMicroLesson: async (profile) => {
    const { activeSession } = get();
    if (!activeSession) return;

    const updatedSession: ConceptMasterSession = {
      ...activeSession,
      microLessonActive: false,
      activeMicroLesson: undefined,
      updatedAt: new Date().toISOString(),
    };

    await saveSessionToFirestore(updatedSession);
    set({ activeSession: updatedSession });
    await get().nextQuestion(profile);
  },

  resumeSession: (session) => {
    set({
      activeSession: session,
      activeView: 'learning',
      userAnswer: '',
      currentEvaluation: null,
      hintLevelRequested: 0,
      formulaVisible: STAGE_ASSISTANCE_MATRIX[session.currentStage].formulaMode === 'visible',
    });
  },

  loadUserSessions: async (userId) => {
    const sessions = await fetchUserSessionsFromFirestore(userId);
    set({ recentSessions: sessions });
  },

  resetJourney: () => {
    set({
      activeSession: null,
      activeView: 'setup',
      userAnswer: '',
      currentEvaluation: null,
      hintLevelRequested: 0,
      uploadedFiles: [],
      extractionResult: null,
    });
  },
}));
