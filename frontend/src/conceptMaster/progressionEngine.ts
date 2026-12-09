import type {
  MasteryStage,
  MasteryLevel,
  AssistancePolicy,
  QuestionAttempt,
  MistakeCategory,
} from '../types/conceptMaster';

export const STAGE_ASSISTANCE_MATRIX: Record<MasteryStage, AssistancePolicy> = {
  FOUNDATION: {
    formulaMode: 'visible',
    maxHints: 4,
    hintLevelAllowed: 'step_by_step',
    solutionDelay: 'immediate',
  },
  BASIC: {
    formulaMode: 'visible',
    maxHints: 3,
    hintLevelAllowed: 'step_by_step',
    solutionDelay: 'immediate',
  },
  GUIDED: {
    formulaMode: 'optional',
    maxHints: 3,
    hintLevelAllowed: 'conceptual',
    solutionDelay: 'delayed',
  },
  INTERMEDIATE: {
    formulaMode: 'hidden_button',
    maxHints: 2,
    hintLevelAllowed: 'conceptual',
    solutionDelay: 'delayed',
  },
  ADVANCED: {
    formulaMode: 'concept_reminder',
    maxHints: 1,
    hintLevelAllowed: 'directional',
    solutionDelay: 'restricted',
  },
  COMPETITIVE: {
    formulaMode: 'concept_reminder',
    maxHints: 1,
    hintLevelAllowed: 'directional',
    solutionDelay: 'restricted',
  },
  MASTERY: {
    formulaMode: 'none',
    maxHints: 0,
    hintLevelAllowed: 'none',
    solutionDelay: 'post_attempt',
  },
};

export const STAGE_LEVEL_MAP: Record<MasteryStage, MasteryLevel> = {
  FOUNDATION: 1,
  BASIC: 2,
  GUIDED: 3,
  INTERMEDIATE: 4,
  ADVANCED: 5,
  COMPETITIVE: 6,
  MASTERY: 7,
};

export const LEVEL_STAGE_MAP: Record<MasteryLevel, MasteryStage> = {
  0: 'FOUNDATION',
  1: 'FOUNDATION',
  2: 'BASIC',
  3: 'GUIDED',
  4: 'INTERMEDIATE',
  5: 'ADVANCED',
  6: 'COMPETITIVE',
  7: 'MASTERY',
};

/**
 * Calculates the next stage & level based on recent question attempt performance.
 * Rule:
 * - 3 consecutive correct answers without heavy hints -> Advance Stage
 * - 2 consecutive incorrect answers -> Regress Stage (or trigger micro-lesson)
 */
export function calculateNextStage(
  currentStage: MasteryStage,
  currentLevel: MasteryLevel,
  history: QuestionAttempt[]
): { nextStage: MasteryStage; nextLevel: MasteryLevel; stageChanged: boolean; reason: string } {
  if (history.length === 0) {
    return { nextStage: currentStage, nextLevel: currentLevel, stageChanged: false, reason: 'Initial journey start' };
  }

  const recent = history.slice(-3);
  const recentCorrect = recent.filter((a) => a.isCorrect);
  const recentIncorrect = recent.filter((a) => !a.isCorrect);

  const STAGES_ORDER: MasteryStage[] = [
    'FOUNDATION',
    'BASIC',
    'GUIDED',
    'INTERMEDIATE',
    'ADVANCED',
    'COMPETITIVE',
    'MASTERY',
  ];

  const currentIndex = STAGES_ORDER.indexOf(currentStage);

  // Check advancement (3 consecutive correct with low hint dependency)
  if (recent.length >= 3 && recentCorrect.length === 3) {
    const avgHints = recent.reduce((sum, a) => sum + a.hintsUsedCount, 0) / 3;
    if (avgHints <= 2 && currentIndex < STAGES_ORDER.length - 1) {
      const nextStage = STAGES_ORDER[currentIndex + 1];
      const nextLevel = STAGE_LEVEL_MAP[nextStage];
      return {
        nextStage,
        nextLevel,
        stageChanged: true,
        reason: `3 consecutive correct answers! Advancing to ${nextStage} stage.`,
      };
    }
  }

  // Check regression (2 consecutive incorrect)
  if (recent.length >= 2 && recent.slice(-2).every((a) => !a.isCorrect)) {
    if (currentIndex > 0) {
      const nextStage = STAGES_ORDER[currentIndex - 1];
      const nextLevel = STAGE_LEVEL_MAP[nextStage];
      return {
        nextStage,
        nextLevel,
        stageChanged: true,
        reason: `Struggling at ${currentStage}. Stepping back to ${nextStage} to reinforce fundamentals.`,
      };
    }
  }

  return {
    nextStage: currentStage,
    nextLevel: currentLevel,
    stageChanged: false,
    reason: 'Maintaining current mastery stage.',
  };
}

/**
 * Checks if the student has made repeated mistakes in the same category recently.
 * Triggers a Micro-Lesson if 2 or more recent errors share the same mistake category.
 */
export function shouldTriggerMicroLesson(history: QuestionAttempt[]): {
  trigger: boolean;
  mistakeCategory?: MistakeCategory;
} {
  const incorrect = history.filter((a) => !a.isCorrect).slice(-4);
  if (incorrect.length < 2) return { trigger: false };

  const categories = incorrect
    .map((a) => a.detectedMistakeCategory)
    .filter((c): c is MistakeCategory => !!c && c !== 'unknown');

  // Count occurrences
  const counts: Record<string, number> = {};
  for (const cat of categories) {
    counts[cat] = (counts[cat] || 0) + 1;
    if (counts[cat] >= 2) {
      return { trigger: true, mistakeCategory: cat };
    }
  }

  return { trigger: false };
}
