import { collection, addDoc, getDocs, query, where, orderBy, limit, doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { callGemini, extractJsonObject } from '../ai/geminiClient';
import { buildBuddySystemPrompt } from '../ai/prompts';
import {
  QUESTION_GENERATION_PROMPT,
  CONCEPT_EXPLANATION_PROMPT,
  MISTAKE_ANALYSIS_PROMPT,
} from '../ai/conceptMasterPrompts';
import type {
  ConceptMasterQuestion,
  MasteryLevel,
  MasteryStage,
  MicroLesson,
  ConceptMasterSession,
  MistakeCategory,
} from '../types/conceptMaster';
import type { UserProfile } from '../types';
import { sanitizeForFirestore } from '../utils/firestoreSanitize';

/**
 * Generates an adaptive question for Concept Master matching current MasteryLevel and MasteryStage.
 */
export async function generateNextConceptQuestion(
  subject: string,
  topic: string,
  level: MasteryLevel,
  stage: MasteryStage,
  profile?: Partial<UserProfile>
): Promise<ConceptMasterQuestion> {
  const buddySystemPrompt = buildBuddySystemPrompt(
    profile?.buddyPersonality || 'chill_friend',
    profile?.buddyName || 'Buddy',
    undefined,
    profile
  );

  const prompt = `${buddySystemPrompt}
${QUESTION_GENERATION_PROMPT}

TARGET GENERATION TASK:
Subject: ${subject}
Topic: ${topic}
Requested Mastery Level: Level ${level}
Requested Mastery Stage: ${stage}
Student Target Exam: ${profile?.examTargetMode || 'General Board Exams'}

Generate 1 high-yield, adaptive practice problem for Level ${level}.
CRITICAL: Return ONLY a valid JSON object matching the requested schema. No markdown formatting.`;

  try {
    const text = await callGemini(prompt, {
      temperature: 0.6,
      maxTokens: 4096,
      responseMimeType: 'application/json',
    });

    const parsed = extractJsonObject<ConceptMasterQuestion>(text);
    if (parsed && parsed.text && parsed.correctAnswer) {
      return {
        ...parsed,
        id: parsed.id || `cm_q_${Date.now()}`,
        subject: parsed.subject || subject,
        topic: parsed.topic || topic,
        difficultyLevel: level,
        sourceType: 'ai_generated',
        hints: parsed.hints && parsed.hints.length === 4 ? parsed.hints : [
          `Consider how ${topic} fundamentals apply here.`,
          `Identify the main formula or identity needed.`,
          `Set up the equation or substitution step carefully.`,
          `Execute the calculation to find the final result.`
        ],
      };
    }
  } catch (err) {
    console.warn('ConceptMasterService: Question generation failed, using structured fallback.', err);
  }

  // Fallback question if AI response fails
  return getDefaultFallbackQuestion(subject, topic, level);
}

/**
 * Generates an interactive foundation concept explanation.
 */
export async function generateConceptExplanation(
  subject: string,
  topic: string,
  profile?: Partial<UserProfile>
): Promise<{
  title: string;
  coreIntuition: string;
  essentialFormulas: { label: string; formula: string }[];
  quickExample: { problem: string; solution: string };
  keyCheckQuestion: { text: string; options: string[]; correctIndex: number; explanation: string };
}> {
  const prompt = `${CONCEPT_EXPLANATION_PROMPT}

Target Subject: ${subject}
Target Concept: ${topic}
Student Target Exam: ${profile?.examTargetMode || 'Board Exams'}

Generate a concise, interactive foundation lesson.`;

  try {
    const text = await callGemini(prompt, {
      temperature: 0.5,
      responseMimeType: 'application/json',
    });
    const parsed = extractJsonObject<any>(text);
    if (parsed && parsed.coreIntuition) {
      return parsed;
    }
  } catch (err) {
    console.warn('ConceptMasterService: Explanation generation failed.', err);
  }

  return {
    title: `Understanding ${topic}`,
    coreIntuition: `${topic} is a fundamental concept in ${subject}. It connects basic principles with problem-solving shortcuts.`,
    essentialFormulas: [{ label: 'Primary Formula', formula: 'F(x) = dy/dx' }],
    quickExample: {
      problem: `Basic example of ${topic}`,
      solution: `Apply standard rule step-by-step.`,
    },
    keyCheckQuestion: {
      text: `What is the primary purpose of ${topic}?`,
      options: ['Solve basic problems', 'Analyze rate of change / area', 'Memorize tables', 'None of these'],
      correctIndex: 1,
      explanation: `${topic} provides systematic tools for solving analytical problems.`,
    },
  };
}

/**
 * Generates a targeted Micro-Lesson Intervention when repeated mistakes are detected.
 */
export async function generateMicroLessonIntervention(
  subject: string,
  topic: string,
  mistakeCategory: MistakeCategory,
  profile?: Partial<UserProfile>
): Promise<MicroLesson> {
  const prompt = `${MISTAKE_ANALYSIS_PROMPT}

Target Subject: ${subject}
Target Topic: ${topic}
Detected Repeated Mistake Category: ${mistakeCategory}

Create a short, targeted micro-lesson intervention.`;

  try {
    const text = await callGemini(prompt, {
      temperature: 0.5,
      responseMimeType: 'application/json',
    });

    const parsed = extractJsonObject<MicroLesson>(text);
    if (parsed && parsed.title) {
      return {
        ...parsed,
        id: `micro_${Date.now()}`,
        completed: false,
      };
    }
  } catch (err) {
    console.warn('ConceptMasterService: Micro-lesson generation failed.', err);
  }

  return {
    id: `micro_fallback_${Date.now()}`,
    title: `Fixing ${mistakeCategory.replace(/_/g, ' ')}`,
    targetSubtopic: topic,
    mistakeCategory,
    explanation: `You've encountered a recurring challenge with ${mistakeCategory.replace(/_/g, ' ')}. Let's pause and reinforce the exact concept to eliminate this error.`,
    exampleQuestion: `Sample question targeting ${mistakeCategory.replace(/_/g, ' ')}`,
    exampleSolution: `Apply correct step without repeating the error.`,
    practiceQuestions: [],
    completed: false,
  };
}

/**
 * Saves or updates a ConceptMasterSession in Cloud Firestore.
 */
export async function saveSessionToFirestore(session: ConceptMasterSession): Promise<void> {
  try {
    const sessionRef = doc(db, 'concept_master_sessions', session.id);
    await setDoc(sessionRef, sanitizeForFirestore({
      ...session,
      updatedAt: new Date().toISOString(),
    }), { merge: true });
  } catch (err) {
    console.warn('ConceptMasterService: Firestore save failed (continuing in local state).', err);
  }
}

/**
 * Fetches active session for a specific topic from Firestore.
 */
export async function fetchActiveSessionFromFirestore(
  userId: string,
  topic: string
): Promise<ConceptMasterSession | null> {
  try {
    const q = query(
      collection(db, 'concept_master_sessions'),
      where('userId', '==', userId),
      where('topic', '==', topic),
      where('completed', '==', false),
      orderBy('updatedAt', 'desc'),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as ConceptMasterSession;
    }
  } catch (err) {
    console.warn('ConceptMasterService: Firestore fetch failed.', err);
  }
  return null;
}

/**
 * Fetches recent sessions for a user.
 */
export async function fetchUserSessionsFromFirestore(userId: string): Promise<ConceptMasterSession[]> {
  try {
    const q = query(
      collection(db, 'concept_master_sessions'),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc'),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ConceptMasterSession);
  } catch (err) {
    console.warn('ConceptMasterService: Firestore fetch user sessions failed.', err);
    return [];
  }
}

/**
 * Fallback questions if offline or API error occurs.
 */
function getDefaultFallbackQuestion(subject: string, topic: string, level: MasteryLevel): ConceptMasterQuestion {
  return {
    id: `fallback_q_${level}_${Date.now()}`,
    text: `Evaluate the foundational expression for ${topic} at Level ${level}: Find derivative/integral of f(x) = x^2 + 3x.`,
    subject,
    topic,
    subtopic: `${topic} Fundamentals`,
    questionType: 'mcq',
    options: ['2x + 3', 'x^3/3 + 3x', '2x', 'x^2 + 3'],
    correctAnswer: '2x + 3',
    explanation: 'Apply standard power rule: d/dx(x^2) = 2x, d/dx(3x) = 3. Sum = 2x + 3.',
    formulaHint: 'd/dx (x^n) = n*x^(n-1)',
    hints: [
      `Recall the fundamental rule for ${topic}.`,
      'Apply the rule term by term to x^2 and 3x.',
      'Differentiate x^2 to get 2x and 3x to get 3.',
      'Combine the terms to get 2x + 3.'
    ],
    difficultyLevel: level,
    dimensionComplexity: { conceptual: 2, calculation: 1, steps: 1, insight: 1 },
    sourceType: 'ai_generated',
  };
}
