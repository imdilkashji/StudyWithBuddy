import { callGemini, extractJsonObject } from '../ai/geminiClient';
import { EVALUATION_PROMPT } from '../ai/conceptMasterPrompts';
import type { ConceptMasterQuestion, MistakeCategory } from '../types/conceptMaster';

export interface EvaluationResult {
  isCorrect: boolean;
  scoreRatio: number;
  studentApproachAnalysis?: string;
  feedbackReasoning: string;
  detectedMistakeCategory?: MistakeCategory;
}

/**
 * Normalizes answer string by removing spaces, lowercasing, and standardizing math notation.
 */
function normalizeAnswer(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/\\/g, '')
    .replace(/\+c$/g, '') // ignore constant of integration casing/spacing
    .replace(/\+C$/g, '');
}

/**
 * Evaluates student answer combining deterministic checks with AI semantic evaluation fallback.
 */
export async function evaluateStudentAnswer(
  question: ConceptMasterQuestion,
  userAnswer: string
): Promise<EvaluationResult> {
  const normUser = normalizeAnswer(userAnswer);
  const normCorrect = normalizeAnswer(question.correctAnswer);

  // 1. Direct exact or normalized match
  if (normUser === normCorrect) {
    return {
      isCorrect: true,
      scoreRatio: 1.0,
      studentApproachAnalysis: 'Spot on! Your solution matches the exact expected answer.',
      feedbackReasoning: 'Excellent job! You applied the correct method and obtained the exact answer.',
    };
  }

  // 2. MCQ Option matching (e.g. "A", "Option A", "A. ...")
  if (question.questionType === 'mcq' && question.options) {
    const userClean = userAnswer.trim().toUpperCase();
    const correctClean = question.correctAnswer.trim().toUpperCase();
    
    if (userClean === correctClean || userClean.startsWith(correctClean[0])) {
      return {
        isCorrect: true,
        scoreRatio: 1.0,
        studentApproachAnalysis: 'Correct option selected.',
        feedbackReasoning: 'Great selection! You picked the right option.',
      };
    }
  }

  // 3. Numerical Tolerance Check (for numerical questions, e.g. 3.14 vs 3.14159)
  const numUser = parseFloat(userAnswer);
  const numCorrect = parseFloat(question.correctAnswer);
  if (!isNaN(numUser) && !isNaN(numCorrect)) {
    const diff = Math.abs(numUser - numCorrect);
    if (diff < 0.05 || (numCorrect !== 0 && diff / Math.abs(numCorrect) < 0.02)) {
      return {
        isCorrect: true,
        scoreRatio: 1.0,
        studentApproachAnalysis: 'Numerical value is well within precision tolerance.',
        feedbackReasoning: 'Correct numerical value! Your calculation is precise.',
      };
    }
  }

  // 4. AI Semantic Evaluation Fallback for complex expressions, steps, or conceptual short answers
  try {
    const prompt = `${EVALUATION_PROMPT}

QUESTION DETAILS:
Question: ${question.text}
Subject: ${question.subject} | Topic: ${question.topic}
Question Type: ${question.questionType}
Expected Correct Answer: ${question.correctAnswer}
Explanation / Solution: ${question.explanation}

STUDENT SUBMITTED ANSWER:
"${userAnswer}"

Evaluate if the student's answer is mathematically, logically, or conceptually equivalent to the expected answer.`;

    const text = await callGemini(prompt, { temperature: 0.2, responseMimeType: 'application/json' });
    const parsed = extractJsonObject<EvaluationResult>(text);
    if (parsed && typeof parsed.isCorrect === 'boolean') {
      return {
        isCorrect: parsed.isCorrect,
        scoreRatio: parsed.scoreRatio ?? (parsed.isCorrect ? 1.0 : 0.0),
        studentApproachAnalysis: parsed.studentApproachAnalysis || (parsed.isCorrect ? 'Correct reasoning' : 'Incorrect reasoning'),
        feedbackReasoning: parsed.feedbackReasoning || (parsed.isCorrect ? 'Well done!' : 'Not quite. Check the solution steps.'),
        detectedMistakeCategory: parsed.detectedMistakeCategory || (parsed.isCorrect ? undefined : 'concept_misunderstanding'),
      };
    }
  } catch (err) {
    console.warn('ConceptMaster: AI Answer Evaluation failed, falling back to local heuristic.', err);
  }

  // Fallback if AI check fails or returns invalid response
  return {
    isCorrect: false,
    scoreRatio: 0.0,
    studentApproachAnalysis: 'Answer does not match expected result.',
    feedbackReasoning: `Expected: ${question.correctAnswer}. Check your steps against the explanation.`,
    detectedMistakeCategory: 'calculation_error',
  };
}
