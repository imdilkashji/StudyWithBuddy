import type {
  QuestionAttempt,
  MasteryDimensionScores,
  ConceptMasterSession,
} from '../types/conceptMaster';

/**
 * Deterministically calculates multidimensional mastery scores from question attempt history.
 * Does NOT rely on opaque LLM scores alone.
 */
export function calculateMasteryScores(history: QuestionAttempt[]): MasteryDimensionScores {
  if (!history || history.length === 0) {
    return {
      conceptUnderstanding: 0,
      problemSolving: 0,
      independentSolving: 0,
      advancedPerformance: 0,
      consistency: 0,
      overallScore: 0,
    };
  }

  // 1. Concept Understanding (Levels 0-2)
  const foundationAttempts = history.filter((a) => a.difficultyLevel <= 2);
  const foundationCorrect = foundationAttempts.filter((a) => a.isCorrect);
  const conceptUnderstanding = foundationAttempts.length > 0
    ? Math.round((foundationCorrect.length / foundationAttempts.length) * 100)
    : 50; // default initial baseline

  // 2. Problem Solving (Levels 3-4)
  const intermediateAttempts = history.filter((a) => a.difficultyLevel === 3 || a.difficultyLevel === 4);
  const intermediateCorrect = intermediateAttempts.filter((a) => a.isCorrect);
  const problemSolving = intermediateAttempts.length > 0
    ? Math.round((intermediateCorrect.length / intermediateAttempts.length) * 100)
    : 30;

  // 3. Independent Solving (Correct answers with <= 1 hint used)
  const correctAttempts = history.filter((a) => a.isCorrect);
  const unassistedCorrect = correctAttempts.filter((a) => a.hintsUsedCount <= 1 && !a.formulaRequested);
  const independentSolving = correctAttempts.length > 0
    ? Math.round((unassistedCorrect.length / correctAttempts.length) * 100)
    : 0;

  // 4. Advanced Performance (Levels 5-7)
  const advancedAttempts = history.filter((a) => a.difficultyLevel >= 5);
  const advancedCorrect = advancedAttempts.filter((a) => a.isCorrect);
  const advancedPerformance = advancedAttempts.length > 0
    ? Math.round((advancedCorrect.length / advancedAttempts.length) * 100)
    : 0;

  // 5. Consistency Score (streak of last 5 attempts & low mistake recurrence)
  const recent5 = history.slice(-5);
  const recentCorrect = recent5.filter((a) => a.isCorrect).length;
  const consistency = Math.round((recentCorrect / Math.max(1, recent5.length)) * 100);

  // 6. Overall Weighted Mastery Score
  const overallScore = Math.round(
    conceptUnderstanding * 0.25 +
    problemSolving * 0.25 +
    independentSolving * 0.20 +
    advancedPerformance * 0.20 +
    consistency * 0.10
  );

  return {
    conceptUnderstanding: Math.min(100, Math.max(0, conceptUnderstanding)),
    problemSolving: Math.min(100, Math.max(0, problemSolving)),
    independentSolving: Math.min(100, Math.max(0, independentSolving)),
    advancedPerformance: Math.min(100, Math.max(0, advancedPerformance)),
    consistency: Math.min(100, Math.max(0, consistency)),
    overallScore: Math.min(100, Math.max(0, overallScore)),
  };
}

/**
 * Checks if a student satisfies full mastery criteria for a concept.
 * Criteria:
 * - Overall score >= 80%
 * - Independent solving >= 70%
 * - Solved at least 2 questions at Level 5 or higher
 */
export function checkMasteryCompletion(session: ConceptMasterSession): boolean {
  const { masteryScores, history } = session;
  const advancedSolves = history.filter((a) => a.isCorrect && a.difficultyLevel >= 5);

  return (
    masteryScores.overallScore >= 80 &&
    masteryScores.independentSolving >= 70 &&
    advancedSolves.length >= 2
  );
}
