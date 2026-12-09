export type MasteryLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type MasteryStage =
  | 'FOUNDATION'
  | 'BASIC'
  | 'GUIDED'
  | 'INTERMEDIATE'
  | 'ADVANCED'
  | 'COMPETITIVE'
  | 'MASTERY';

export interface AssistancePolicy {
  formulaMode: 'visible' | 'optional' | 'hidden_button' | 'concept_reminder' | 'none';
  maxHints: number;
  hintLevelAllowed: 'step_by_step' | 'conceptual' | 'directional' | 'none';
  solutionDelay: 'immediate' | 'delayed' | 'post_attempt' | 'restricted';
}

export type MistakeCategory =
  | 'concept_misunderstanding'
  | 'formula_recall'
  | 'wrong_formula_selection'
  | 'calculation_error'
  | 'algebra_error'
  | 'sign_error'
  | 'unit_error'
  | 'misread_question'
  | 'method_selection_error'
  | 'logical_reasoning_error'
  | 'incomplete_solution'
  | 'careless_mistake'
  | 'unknown';

export interface MasteryDimensionScores {
  conceptUnderstanding: number; // 0 - 100
  problemSolving: number;       // 0 - 100
  independentSolving: number;    // 0 - 100
  advancedPerformance: number;   // 0 - 100
  consistency: number;           // 0 - 100
  overallScore: number;          // 0 - 100
}

export interface DimensionComplexity {
  conceptual: number;  // 1 - 5
  calculation: number; // 1 - 5
  steps: number;       // 1 - 5
  insight: number;     // 1 - 5
}

export interface ConceptMasterQuestion {
  id: string;
  text: string;
  subject: string;
  topic: string;
  subtopic?: string;
  questionType: 'mcq' | 'numerical' | 'short_answer' | 'conceptual';
  options?: string[];
  correctAnswer: string;
  explanation: string;
  formulaHint?: string;
  hints: string[]; // [Hint 1: Direction, Hint 2: Concept, Hint 3: Direct, Hint 4: Strong]
  difficultyLevel: MasteryLevel;
  dimensionComplexity: DimensionComplexity;
  sourceType: 'source_material' | 'adapted_material' | 'ai_generated';
  originalSourceId?: string;
  repeatedYears?: string;
}

export interface QuestionAttempt {
  id: string;
  questionId: string;
  questionText: string;
  difficultyLevel: MasteryLevel;
  userAnswer: string;
  isCorrect: boolean;
  timeSpentSeconds: number;
  hintsUsedCount: number;
  highestHintLevelUsed: number; // 0 = none, 1-4
  formulaRequested: boolean;
  detectedMistakeCategory?: MistakeCategory;
  feedbackReasoning?: string;
  timestamp: string;
}

export interface MicroLesson {
  id: string;
  title: string;
  targetSubtopic: string;
  mistakeCategory: MistakeCategory;
  explanation: string;
  exampleQuestion: string;
  exampleSolution: string;
  practiceQuestions: ConceptMasterQuestion[];
  completed: boolean;
}

export interface ConceptMasterSession {
  id: string;
  userId: string;
  subject: string;
  topic: string;
  targetExam?: string;
  currentStage: MasteryStage;
  currentLevel: MasteryLevel;
  currentQuestionIndex: number;
  activeQuestion?: ConceptMasterQuestion;
  extractedQuestions: ConceptMasterQuestion[];
  history: QuestionAttempt[];
  masteryScores: MasteryDimensionScores;
  microLessonActive: boolean;
  activeMicroLesson?: MicroLesson;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MaterialExtractionResult {
  conceptsIdentified: string[];
  formulasExtracted: { title: string; formula: string }[];
  sourceQuestions: ConceptMasterQuestion[];
  adaptedQuestions: ConceptMasterQuestion[];
}
