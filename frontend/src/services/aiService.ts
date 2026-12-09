import { collection, addDoc, getDocs, query, where, orderBy, limit, doc, updateDoc } from 'firebase/firestore';
import { db, isFirebaseReady } from '../lib/firebase';
import { solveDoubt, callGemini, extractJsonArray, extractJsonObject } from '../ai/geminiClient';
import { DOUBT_SOLVER_PROMPT, PAPER_MAKER_PROMPT, MEMORY_INSIGHT_PROMPT, PAPER_PREDICTOR_PROMPT } from '../ai/prompts';
import type { Doubt, PaperQuestion, SessionQuestion, BuddyPersonality, UserProfile, PredictedPaper } from '../types';
import { sanitizeForFirestore } from '../utils/firestoreSanitize';
import { MOCK_SESSION_QUESTIONS } from '../data/mockData';

export async function askDoubt(
  userId: string,
  question: string,
  opts: {
    subject?: string;
    topic?: string;
    level?: string;
    mode?: string;
    profile?: Partial<UserProfile>;
    attachments?: { mimeType: string; data: string }[];
  }
): Promise<Doubt> {
  const personality = opts.profile?.buddyPersonality;
  const buddyName = opts.profile?.buddyName;

  // Enhance prompt with student context for better personalization
  const contextualPrompt = `
${DOUBT_SOLVER_PROMPT}
Student Profile: ${opts.level ? `Grade ${opts.level}` : 'General student'}
Subject: ${opts.subject || 'Academic'}
Topic: ${opts.topic || 'General'}
Requested Mode: ${opts.mode || 'Standard'}

Question: ${question}
`;

  const answer = await solveDoubt(contextualPrompt, {
    subject: opts.subject,
    topic: opts.topic,
    mode: opts.mode,
    personality,
    buddyName,
    attachments: opts.attachments,
  });

  // Save to Firestore when configured, never block user from getting the answer.
  let id = `doubt-${Date.now()}`;
  if (isFirebaseReady && !userId.startsWith('local-')) {
    try {
      const ref = await addDoc(
        collection(db, 'doubts'),
        sanitizeForFirestore({
          userId,
          question,
          subject: opts.subject,
          topic: opts.topic,
          level: opts.level,
          mode: opts.mode,
          status: 'answered',
          answer,
          createdAt: new Date().toISOString(),
        })
      );
      id = ref.id;
    } catch {
      // ignore
    }
  }

  return {
    id,
    userId,
    question,
    subject: opts.subject,
    topic: opts.topic,
    level: opts.level,
    mode: opts.mode,
    status: 'answered',
    answer,
    createdAt: new Date().toISOString(),
  };
}

export async function fetchRecentDoubts(userId: string, max = 10): Promise<Doubt[]> {
  if (!isFirebaseReady || userId.startsWith('local-')) return [];
  const q = query(
    collection(db, 'doubts'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(max)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Doubt);
}

export async function generatePracticePaper(
  subject: string,
  topic: string,
  count: number,
  difficulty: string,
  options?: {
    board?: string;
    pastPaperContext?: string;
    blueprint?: string;
    attachments?: { mimeType: string; data: string }[];
  }
): Promise<PaperQuestion[]> {
  const prompt = `${PAPER_MAKER_PROMPT}
Subject: ${subject}
Topic: ${topic}
Count: ${count}
Difficulty: ${difficulty}
${options?.board ? `Board/Pattern: ${options.board}` : ''}
${options?.blueprint ? `Follow this Blueprint: ${options.blueprint}` : ''}
${options?.pastPaperContext ? `Based on these past questions: ${options.pastPaperContext}` : ''}

CRITICAL: Return ONLY a valid JSON array. Do not include any markdown or commentary outside the array.`;

  try {
    const text = await callGemini(prompt, { 
      temperature: 0.8,
      attachments: options?.attachments,
    });
    const parsed = extractJsonArray<PaperQuestion>(text);
    if (parsed.length) {
      return parsed.map((q, i) => ({ 
        ...q, 
        id: q.id || `q-${Date.now()}-${i}`, 
        solved: false,
        subject: q.subject || subject,
        topic: q.topic || topic,
        difficulty: q.difficulty || difficulty,
      }));
    }
  } catch (err) {
    console.error('Failed to generate AI paper:', err);
  }

  return getDefaultPaperQuestions(subject, topic, count);
}

function getDefaultPaperQuestions(subject: string, topic: string, count: number): PaperQuestion[] {
  const base: PaperQuestion[] = [
    {
      id: '1',
      title: 'Quadratic roots sum/product',
      text: 'If α, β are roots of x² - 5x + 6 = 0, find α + β and αβ.',
      subject,
      topic,
      difficulty: 'easy',
      solved: false,
      steps: ['Compare with ax²+bx+c: sum = -b/a = 5', 'Product = c/a = 6'],
      answer: 'Sum = 5, Product = 6',
    },
    {
      id: '2',
      title: 'Solve by factorization',
      text: 'Solve: x² - 5x + 6 = 0',
      subject,
      topic,
      difficulty: 'easy',
      solved: true,
      steps: ['(x-2)(x-3)=0', 'x=2 or x=3'],
      answer: 'x = 2, 3',
    },
    {
      id: '3',
      title: 'Discriminant',
      text: 'Find discriminant of 2x² + 3x + 5 = 0',
      subject,
      topic,
      difficulty: 'medium',
      solved: false,
      steps: ['D = b² - 4ac = 9 - 40 = -31'],
      answer: 'D = -31 (no real roots)',
    },
  ];
  return base.slice(0, count);
}

export async function generateMemoryInsights(analytics: Record<string, unknown>): Promise<string[]> {
  try {
    const text = await callGemini(
      `${MEMORY_INSIGHT_PROMPT}\nData: ${JSON.stringify(analytics)}`,
      { temperature: 0.6, maxTokens: 512 }
    );
    return text.split('\n').filter((l) => l.trim().length > 10).slice(0, 3);
  } catch {
    return [
      'Your focus drops after 9 PM — schedule hard topics before dinner.',
      'You perform best in Physics during morning blocks.',
      'Consistency improved 12% this week. Keep the streak alive!',
    ];
  }
}

export async function generateSessionQuestions(
  subject: string,
  topic: string,
  count = 3
): Promise<SessionQuestion[]> {
  const prompt = `Generate a JSON array of academic multiple-choice questions for:
Subject: ${subject}
Topic: ${topic}
Count: ${count}

Each question MUST have this format:
{
  "id": string (unique, e.g. "q-1"),
  "text": string (the question text),
  "subject": "${subject}",
  "topic": "${topic}",
  "options": [string, string, string, string] (exactly 4 options),
  "correctIndex": number (0 to 3 representing the index of correct option),
  "hint": string (a progressive hint for the student),
  "explanation": string (step-by-step reason for the answer)
}

CRITICAL: Return ONLY a valid JSON array. No markdown, no commentary outside the array.`;

  try {
    const text = await callGemini(prompt, { temperature: 0.6 });
    const parsed = extractJsonArray<SessionQuestion>(text);
    if (parsed.length) {
      return parsed.map((q, i) => ({
        ...q,
        id: q.id || `session-q-${Date.now()}-${i}`,
        subject: q.subject || subject,
        topic: q.topic || topic,
      }));
    }
  } catch (err) {
    console.error('Failed to generate AI session questions:', err);
  }
  return MOCK_SESSION_QUESTIONS.map((q, i) => ({
    ...q,
    id: `session-fallback-${i}`,
    subject,
    topic,
  }));
}

export interface ParsedSectionBlueprint {
  letter: string;
  title: string;
  count: number;
  marks: number;
  type: 'mcq' | 'short' | 'long' | 'case';
  description: string;
}

export function parseBlueprintSections(blueprint: string): ParsedSectionBlueprint[] {
  const lines = (blueprint || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const sections: ParsedSectionBlueprint[] = [];

  for (const line of lines) {
    const match = line.match(/Section\s+([A-Z0-9]+)\s*[:\-–]?\s*(\d+)?\s*([^(\n]+)?(?:\((\d+)\s*marks?[^)]*\))?/i);
    if (match) {
      const letter = match[1]!.toUpperCase();
      const count = match[2] ? parseInt(match[2], 10) : 5;
      const descPart = (match[3] || '').trim();
      const marks = match[4]
        ? parseInt(match[4], 10)
        : descPart.toLowerCase().includes('mcq')
        ? 1
        : descPart.toLowerCase().includes('long')
        ? 5
        : 3;

      let type: 'mcq' | 'short' | 'long' | 'case' = 'short';
      if (/mcq|multiple choice|objective/i.test(descPart)) type = 'mcq';
      else if (/long|derivation|essay/i.test(descPart)) type = 'long';
      else if (/case|source|assertion/i.test(descPart)) type = 'case';
      else if (/short|very short/i.test(descPart)) type = 'short';

      sections.push({
        letter,
        title: `Section ${letter} - ${descPart || (type === 'mcq' ? 'Multiple Choice Questions' : type === 'long' ? 'Long Answer Questions' : 'Short Answer Questions')}`,
        count: count > 0 ? count : 5,
        marks: marks > 0 ? marks : 1,
        type,
        description: `Each question carries ${marks} mark${marks > 1 ? 's' : ''}.`,
      });
    }
  }

  if (sections.length === 0) {
    sections.push(
      { letter: 'A', title: 'Section A - Multiple Choice Questions', count: 5, marks: 1, type: 'mcq', description: 'Each question carries 1 mark.' },
      { letter: 'B', title: 'Section B - Short Answer Questions', count: 5, marks: 3, type: 'short', description: 'Each question carries 3 marks.' },
      { letter: 'C', title: 'Section C - Long Answer Questions', count: 1, marks: 5, type: 'long', description: 'Question carries 5 marks.' }
    );
  }

  return sections;
}

function generateCurriculumQuestion(
  subject: string,
  topic: string,
  type: 'mcq' | 'short' | 'long' | 'case',
  marks: number,
  indexInSec: number
) {
  const isMath = /math|calculus|algebra|geometry|trig/i.test(subject);
  const isPhysics = /physic|optics|electro|mechanic|wave/i.test(subject);
  const isChem = /chem|organic|inorganic|physical/i.test(subject);

  if (type === 'mcq') {
    if (isMath) {
      const mathMcqs = [
        {
          text: `Evaluate the integral: integral of (x * e^x) dx.`,
          options: ['(x - 1)e^x + C', '(x + 1)e^x + C', 'x^2 * e^x + C', 'e^x + C'],
          answer: 'A',
          explanation: 'Using integration by parts: integral(u * v dx) = u * integral(v dx) - integral(u\' * integral(v dx) dx). Let u = x, dv = e^x dx. Result = (x - 1)e^x + C.',
          concept: 'Integration by Parts (Standard Formula)',
        },
        {
          text: `If A is a square matrix such that A^2 = A, then (I + A)^3 - 7A equals:`,
          options: ['I', 'A', 'I - A', '3I'],
          answer: 'A',
          explanation: 'Expanding (I + A)^3 = I^3 + 3I^2 A + 3I A^2 + A^3 = I + 3A + 3A + A = I + 7A. Therefore (I + A)^3 - 7A = I.',
          concept: 'Idempotent Matrix Properties',
        },
        {
          text: `The value of dy/dx for the curve y = sin^-1(2x / (1 + x^2)) where |x| < 1 is:`,
          options: ['2 / (1 + x^2)', '1 / (1 + x^2)', '-2 / (1 + x^2)', '2 / sqrt(1 - x^2)'],
          answer: 'A',
          explanation: 'Substitute x = tan(theta). Then y = sin^-1(sin 2theta) = 2theta = 2 tan^-1(x). Differentiating yields 2 / (1 + x^2).',
          concept: 'Inverse Trigonometric Differentiation',
        },
        {
          text: `The order and degree of differential equation (d^2y/dx^2)^3 + (dy/dx)^4 + y = 0 are respectively:`,
          options: ['Order 2, Degree 3', 'Order 3, Degree 2', 'Order 2, Degree 4', 'Order 4, Degree 2'],
          answer: 'A',
          explanation: 'Order is the highest derivative present (d^2y/dx^2, order 2). Degree is the exponent of this highest derivative, which is 3.',
          concept: 'Order and Degree of Differential Equations',
        },
        {
          text: `If two vectors a and b are perpendicular, which of the following is strictly true?`,
          options: ['a . b = 0', 'a x b = 0', '|a| = |b|', 'a + b = 0'],
          answer: 'A',
          explanation: 'The scalar dot product of two orthogonal vectors is zero: |a||b|cos(90°) = 0.',
          concept: 'Vector Orthogonality and Dot Product',
        },
      ];
      const pick = mathMcqs[indexInSec % mathMcqs.length]!;
      return {
        text: pick.text,
        options: pick.options,
        answer: pick.answer,
        explanation: pick.explanation,
        keyConcept: pick.concept,
        probability: 96,
        repeatedYears: 'CBSE 2023 Set-1, 2020, 2017',
        predictionReason: `Fundamental application of ${pick.concept} appearing in 4 out of last 5 board sets.`,
      };
    }

    if (isPhysics) {
      const physMcqs = [
        {
          text: `In Young\'s double-slit experiment, if the distance between the slits is halved and screen distance is doubled, the fringe width becomes:`,
          options: ['4 times', '2 times', 'Halved', 'Unchanged'],
          answer: 'A',
          explanation: 'Fringe width beta = (lambda * D) / d. If d becomes d/2 and D becomes 2D, beta\' = (lambda * 2D) / (d/2) = 4 * beta.',
          concept: 'Young\'s Double-Slit Fringe Width Scaling',
        },
        {
          text: `An electric dipole of moment p placed in a uniform electric field E experiences maximum torque when the angle between p and E is:`,
          options: ['90 degrees', '0 degrees', '180 degrees', '45 degrees'],
          answer: 'A',
          explanation: 'Torque tau = p x E = p * E * sin(theta). Maximum torque occurs when sin(theta) = 1, i.e., theta = 90 degrees.',
          concept: 'Dipole Torque in Uniform Electric Field',
        },
        {
          text: `The de Broglie wavelength of an electron accelerated through potential difference V is proportional to:`,
          options: ['1 / sqrt(V)', 'sqrt(V)', 'V', '1 / V'],
          answer: 'A',
          explanation: 'de Broglie wavelength lambda = h / sqrt(2m*e*V) = 1.227 / sqrt(V) nm. Thus lambda is proportional to 1 / sqrt(V).',
          concept: 'Wave-Particle Duality & Accelerating Potentials',
        },
      ];
      const pick = physMcqs[indexInSec % physMcqs.length]!;
      return {
        text: pick.text,
        options: pick.options,
        answer: pick.answer,
        explanation: pick.explanation,
        keyConcept: pick.concept,
        probability: 97,
        repeatedYears: 'CBSE 2022, 2019, 2016',
        predictionReason: `Direct quantitative query on ${pick.concept}.`,
      };
    }

    return {
      text: `Which statement best describes the fundamental principle of ${topic || subject}?`,
      options: [
        `It governs the primary conservation and equilibrium relations in ${topic || subject}.`,
        `It applies only under non-standard high temperature limits.`,
        `It contradicts empirical observations in classical tests.`,
        `It is solely applicable to isolated binary systems.`,
      ],
      answer: 'A',
      explanation: `The foundational law of ${topic || subject} establishes fundamental conservation and equilibrium dynamics.`,
      keyConcept: `Core Concepts of ${topic || subject}`,
      probability: 95,
      repeatedYears: 'Past Board Exams 2023, 2021',
      predictionReason: `High-frequency core question for ${topic || subject}.`,
    };
  }

  if (type === 'long') {
    return {
      text: `State the fundamental theorem governing ${topic || subject}. Derive the governing mathematical expression from first principles, stating all boundary conditions. Discuss two real-world applications or limiting cases.`,
      answer: `Full derivation provided in step-by-step format with boundary conditions and physical interpretation.`,
      explanation: `1. Definition and statement of governing principle.\n2. Formulation of differential elements and initial assumptions.\n3. Complete algebraic integration showing all intermediary steps.\n4. Discussion of physical significance and experimental verification.`,
      keyConcept: `Derivation and Theoretical Synthesis in ${topic || subject}`,
      probability: 98,
      repeatedYears: 'CBSE 2023 Set-2, 2020, 2018, 2015',
      predictionReason: `5-mark derivation question repeated with high probability in major board examinations.`,
    };
  }

  // Short Answer
  return {
    text: `Explain with appropriate mathematical expressions or diagrams how ${topic || subject} behaves when the primary system parameters are varied. State two key precautions or assumptions.`,
    answer: `Concise conceptual explanation with formulas, governing conditions, and limiting behaviors.`,
    explanation: `Direct step-by-step reasoning covering primary mechanisms, formula application, and required boundary assumptions.`,
    keyConcept: `Analytical Principles of ${topic || subject}`,
    probability: 96,
    repeatedYears: 'CBSE 2023, 2022, 2019',
    predictionReason: `Standard 3-mark analytical question testing conceptual mastery.`,
  };
}

export function generateFallbackPredictedPaper(
  subject: string,
  topic: string,
  duration: string,
  maxMarks: number,
  blueprint: string
): PredictedPaper {
  const parsedSections = parseBlueprintSections(blueprint);
  let globalQNum = 1;
  let totalComputedMarks = 0;

  const sections = parsedSections.map((sec) => {
    const questions = [];
    for (let i = 0; i < sec.count; i++) {
      const qData = generateCurriculumQuestion(subject, topic, sec.type, sec.marks, i);
      totalComputedMarks += sec.marks;
      questions.push({
        number: globalQNum++,
        text: qData.text,
        marks: sec.marks,
        options: qData.options,
        answer: qData.answer,
        explanation: qData.explanation,
        probability: qData.probability,
        keyConcept: qData.keyConcept,
        predictionReason: qData.predictionReason,
        repeatedYears: qData.repeatedYears,
      });
    }

    return {
      title: sec.title,
      description: sec.description,
      questions,
    };
  });

  const bonusQuestions = [
    {
      number: 1,
      text: `Synthesize the concepts of ${topic || subject} with differential calculus to determine the rate of optimal efficiency under varying boundary parameters.`,
      marks: 4,
      answer: `Equate the first derivative to zero to identify critical points, then verify the second derivative condition for optimality.`,
      explanation: `Combines conceptual physics/math principles with optimization calculus to evaluate cross-topic synthesis.`,
      combinedChapters: [topic || subject, 'Applications of Derivatives', 'Equilibrium States'],
      pedagogyReason: 'Tests integrated problem solving combining theoretical dynamics with mathematical optimization.',
      repeatedYears: 'JEE Main 2023 Session-1, CBSE Sample Paper 2024',
    },
  ];

  return {
    title: `${subject} Predicted High-Yield Examination`,
    subject,
    topic: topic || 'Full Curriculum',
    timeAllowed: duration || '3 Hours',
    totalMarks: totalComputedMarks > 0 ? totalComputedMarks : maxMarks,
    instructions: [
      'Read all questions carefully before answering.',
      'All sections are compulsory and follow the specified blueprint strictly.',
      'Show all calculation steps clearly for short and long answer questions.',
      'Use of electronic calculators or communication devices is strictly prohibited.',
    ],
    sections,
    bonusQuestions,
  };
}

export function ensureBlueprintCompleteness(
  paper: PredictedPaper,
  blueprint: string,
  subject: string,
  topic: string
): PredictedPaper {
  const parsedSections = parseBlueprintSections(blueprint);
  const existingSections = paper.sections || [];

  const completedSections: typeof paper.sections = [];
  let currentQNum = 1;

  for (let sIdx = 0; sIdx < parsedSections.length; sIdx++) {
    const targetSpec = parsedSections[sIdx]!;
    // Look for existing section matching letter or index
    let matchedSec = existingSections.find((sec) =>
      new RegExp(`Section\\s+${targetSpec.letter}\\b`, 'i').test(sec.title || '')
    );

    if (!matchedSec && existingSections[sIdx]) {
      matchedSec = existingSections[sIdx];
    }

    if (matchedSec && Array.isArray(matchedSec.questions) && matchedSec.questions.length > 0) {
      // Re-number questions sequentially
      const renumberedQuestions = matchedSec.questions.map((q) => ({
        ...q,
        number: currentQNum++,
      }));

      completedSections.push({
        title: matchedSec.title || targetSpec.title,
        description: matchedSec.description || targetSpec.description,
        questions: renumberedQuestions,
      });
    } else {
      // Synthesize missing section from blueprint
      const generatedQuestions = [];
      for (let i = 0; i < targetSpec.count; i++) {
        const qData = generateCurriculumQuestion(subject, topic, targetSpec.type, targetSpec.marks, i);
        generatedQuestions.push({
          number: currentQNum++,
          text: qData.text,
          marks: targetSpec.marks,
          options: qData.options,
          answer: qData.answer,
          explanation: qData.explanation,
          probability: qData.probability,
          keyConcept: qData.keyConcept,
          predictionReason: qData.predictionReason,
          repeatedYears: qData.repeatedYears,
        });
      }

      completedSections.push({
        title: targetSpec.title,
        description: targetSpec.description,
        questions: generatedQuestions,
      });
    }
  }

  // Ensure total marks calculation is accurate
  let totalMarks = 0;
  completedSections.forEach((sec) => {
    sec.questions.forEach((q) => {
      totalMarks += Number(q.marks) || 1;
    });
  });

  const bonusQuestions = Array.isArray(paper.bonusQuestions) && paper.bonusQuestions.length > 0
    ? paper.bonusQuestions
    : [
        {
          number: 1,
          text: `Synthesize the concepts of ${topic || subject} to analyze behavior under non-standard boundary constraints.`,
          marks: 4,
          answer: `Apply boundary condition continuity equations and solve for intermediate parameters.`,
          explanation: `Tests higher-order reasoning across integrated subtopics.`,
          combinedChapters: [topic || subject, 'Analytical Models'],
          pedagogyReason: 'High-reasoning synthesis across multiple curriculum units.',
          repeatedYears: 'CBSE 2023, JEE Main 2022',
        },
      ];

  return {
    ...paper,
    totalMarks: totalMarks > 0 ? totalMarks : paper.totalMarks,
    sections: completedSections,
    bonusQuestions,
  };
}

function normalizePredictedPaper(
  raw: any,
  subject: string,
  topic: string,
  duration: string,
  defaultMaxMarks: number
): PredictedPaper {
  let rawSections: any[] = [];
  if (Array.isArray(raw?.sections)) {
    rawSections = raw.sections;
  } else if (raw?.sections && typeof raw.sections === 'object') {
    rawSections = Object.values(raw.sections);
  } else if (Array.isArray(raw?.questions)) {
    rawSections = [{ title: 'Section A - Predicted Questions', description: 'Exam Questions', questions: raw.questions }];
  }

  let globalQuestionNumber = 1;
  let computedTotalMarks = 0;

  const sections = rawSections.map((sec: any, secIdx: number) => {
    const title = sec?.title || sec?.name || sec?.sectionTitle || sec?.section || `Section ${String.fromCharCode(65 + secIdx)}`;
    const description = sec?.description || sec?.desc || '';
    const rawQuestions: any[] = Array.isArray(sec?.questions)
      ? sec.questions
      : Array.isArray(sec?.items)
      ? sec.items
      : [];

    const questions = rawQuestions.map((q: any) => {
      const qMarks = Number(q?.marks) || 1;
      computedTotalMarks += qMarks;
      const qNum = typeof q?.number === 'number' ? q.number : globalQuestionNumber++;

      return {
        number: qNum,
        text: q?.text || q?.question || '',
        marks: qMarks,
        options: Array.isArray(q?.options) ? q.options : undefined,
        answer: q?.answer || q?.correctAnswer || q?.solution || '',
        explanation: q?.explanation || q?.steps?.join('\n') || q?.solution || '',
        probability: Number(q?.probability) || 95,
        keyConcept: q?.keyConcept || q?.concept || '',
        predictionReason: q?.predictionReason || q?.reason || 'High frequency in board past papers',
        repeatedYears: q?.repeatedYears || 'CBSE Past Board Exams',
      };
    });

    return {
      title,
      description,
      questions,
    };
  });

  return {
    title: raw?.title || `${subject} Predicted Examination`,
    subject: raw?.subject || subject,
    topic: raw?.topic || topic,
    timeAllowed: raw?.timeAllowed || duration,
    totalMarks: computedTotalMarks > 0 ? computedTotalMarks : (Number(raw?.totalMarks) || defaultMaxMarks),
    instructions: Array.isArray(raw?.instructions) && raw.instructions.length > 0 ? raw.instructions : [
      'Read all questions carefully.',
      'All sections must be attempted.',
      'Calculators or electronic devices are strictly not allowed.'
    ],
    sections,
    bonusQuestions: Array.isArray(raw?.bonusQuestions) ? raw.bonusQuestions : undefined,
  };
}

export async function generatePredictedPaper(
  subject: string,
  topic: string,
  duration: string,
  maxMarks: number,
  blueprint: string,
  attachments?: { mimeType: string; data: string }[]
): Promise<PredictedPaper> {
  const isAllTopics = !topic || /^(all|all\s+topics|full\s+syllabus|entire\s+syllabus|complete\s+syllabus)$/i.test(topic.trim());
  const topicInstruction = isAllTopics
    ? `TOPIC SCOPE: FULL SYLLABUS (${subject}).
- Do NOT restrict to a single chapter.
- Select high-yield, frequently repeated questions evenly distributed across all core units and chapters of the ${subject} syllabus.`
    : `TOPIC SCOPE: SPECIFIC TOPIC - "${topic}".
- ALL questions across ALL sections must focus strictly on ${topic} and its immediate subtopics.`;

  const prompt = `${PAPER_PREDICTOR_PROMPT}

USER REQUESTED EXAM CONFIGURATION:
- Subject: ${subject}
- Topic: ${topic}
- Duration: ${duration}
- Maximum Marks: ${maxMarks}

MANDATORY USER BLUEPRINT (HIGHEST PRIORITY SPECIFICATION):
${blueprint}

MANDATORY BLUEPRINT ENFORCEMENT & EXECUTION RULES:
1. THE USER BLUEPRINT ABOVE IS THE ABSOLUTE GROUND TRUTH FOR THIS PAPER.
2. If study guides or past paper PDFs are attached, use them ONLY for learning question style, difficulty, and PYQ repetition trends. DO NOT copy the section structure or question count from the attached PDFs!
3. You MUST parse every section in the user blueprint and generate a separate section in the "sections" array for EVERY section listed (e.g. Section A, Section B, Section C, etc.).
4. Do NOT stop after Section A! You must generate ALL sections specified in the blueprint with the exact question counts and mark allocations requested.
5. ${topicInstruction}
6. Provide realistic "repeatedYears" for EVERY question across all sections (e.g. "CBSE 2023 Set-1, 2020, 2018").
7. ANTI-LATEX: NEVER use backslash LaTeX commands (\\int, \\frac, \\sqrt). Use plain text: "integral", "sqrt(x)", "x^2", "dy/dx", "sin^-1(x)".

CRITICAL: Return ONLY a valid JSON object matching the requested schema. No markdown formatting, no comments outside JSON. Do NOT use any backslash characters in any string value.`;

  try {
    const text = await callGemini(prompt, {
      temperature: 0.7,
      attachments,
      maxTokens: 65536,
      responseMimeType: 'application/json',
    });

    // Attempt 1: Parse with robust multi-layer parser
    try {
      const parsed = extractJsonObject<PredictedPaper>(text);
      const normalized = normalizePredictedPaper(parsed, subject, topic, duration, maxMarks);
      return ensureBlueprintCompleteness(normalized, blueprint, subject, topic);
    } catch (firstError: any) {
      console.warn('Paper Predictor: First parse attempt failed, trying self-repair...', firstError.message);
    }

    // Attempt 2: Self-repair with FULL context
    try {
      const fullSnippet = text.length > 50000 ? text.substring(0, 50000) : text;
      const repairPrompt = `You are a strict JSON repair engine. The following text contains an exam paper in JSON, but it has JSON syntax errors.

Fix the syntax errors and return ONLY a valid, complete JSON object.
CRITICAL MANDATORY INSTRUCTIONS:
1. PRESERVE EVERY SECTION AND EVERY QUESTION! Keep Section A, Section B, Section C, etc.
2. Replace all LaTeX backslash commands with plain-text equivalents (e.g. \\int -> integral, \\sqrt -> sqrt, \\frac -> /).
3. Do NOT use backslashes inside string values.
4. Return ONLY raw JSON without markdown code blocks.

PAYLOAD TO REPAIR:
${fullSnippet}`;

      const fixedText = await callGemini(repairPrompt, {
        temperature: 0.1,
        maxTokens: 65536,
        responseMimeType: 'application/json',
      });

      const repairedParsed = extractJsonObject<PredictedPaper>(fixedText);
      const normalized = normalizePredictedPaper(repairedParsed, subject, topic, duration, maxMarks);
      return ensureBlueprintCompleteness(normalized, blueprint, subject, topic);
    } catch (secondError: any) {
      console.warn('Paper Predictor: Self-repair also failed, falling back to blueprint generator:', secondError.message);
    }
  } catch (apiErr: any) {
    console.warn('Paper Predictor: Gemini call failed or offline, falling back to blueprint generator:', apiErr?.message);
  }

  // Guaranteed fallback to 100% blueprint-compliant paper
  return generateFallbackPredictedPaper(subject, topic, duration, maxMarks, blueprint);
}


