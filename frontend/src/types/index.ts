import type { ColorThemeKey, ColorModeKey } from '../constants/theme';

export type BuddyPersonality =
  | 'strict_mentor'
  | 'chill_friend'
  | 'anime_sensei'
  | 'motivational_coach'
  | 'calm_teacher';

export type StudyStyle = 'pomodoro' | 'deep_work' | 'mixed' | 'flexible';
export type MotivationStyle = 'gentle' | 'competitive' | 'gamified' | 'accountability';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  phoneNumber?: string;
  gmail?: string;
  instaHandle?: string;
  discordHandle?: string;
  schoolName?: string;
  classGrade?: string;
  board?: string;
  examTargetMode?: 'board_only' | 'jee' | 'neet' | 'cuet' | 'other_competitive';
  targetExams?: string[];
  schoolTiming?: string;
  tuitionTiming?: string;
  preferredStudyHours?: string;
  sleepTiming?: string;
  weakSubjects?: string[];
  strongSubjects?: string[];
  subjectStudyHours?: Record<string, number>;
  customDirectives?: string;
  colorTheme?: ColorThemeKey;
  colorMode?: ColorModeKey;
  dailyGoalMinutes?: number;
  studyStyle?: StudyStyle;
  motivationStyle?: MotivationStyle;
  buddyName?: string;
  buddyPersonality?: BuddyPersonality;
  buddyTone?: string;
  onboardingComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudyBlock {
  id: string;
  userId: string;
  title: string;
  subject: string;
  topic?: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  questionCount?: number;
  mode?: 'focus' | 'pomodoro' | 'revision';
  status: 'scheduled' | 'in_progress' | 'completed' | 'missed' | 'rescheduled';
  aiPlan?: string;
  progress?: number;
}

export interface StudySession {
  id: string;
  blockId: string;
  userId: string;
  questions: SessionQuestion[];
  currentIndex: number;
  answered: number;
  correct: number;
  flags: number;
  startedAt: string;
  endsAt?: string;
  status: 'active' | 'paused' | 'completed';
}

export interface SessionQuestion {
  id: string;
  text: string;
  subject: string;
  topic: string;
  options: string[];
  correctIndex: number;
  hint?: string;
  explanation?: string;
}

export interface Doubt {
  id: string;
  userId: string;
  question: string;
  subject?: string;
  topic?: string;
  level?: string;
  mode?: string;
  status: 'pending' | 'answered';
  answer?: string;
  attachments?: string[];
  createdAt: string;
}

export interface PracticePaper {
  id: string;
  userId: string;
  title: string;
  subject: string;
  questionCount: number;
  difficulty: 'easy' | 'mixed' | 'hard';
  questions: PaperQuestion[];
  createdAt: string;
}

export interface PaperQuestion {
  id: string;
  title: string;
  text: string;
  subject: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  solved: boolean;
  steps?: string[];
  answer?: string;
  repeatedYears?: string;
}

export interface GamificationState {
  xp: number;
  level: number;
  streak: number;
  longestStreak: number;
  achievements: string[];
  lastStudyDate?: string;
}

export interface AnalyticsSnapshot {
  studyHoursWeek: number;
  consistencyScore: number;
  productivityScore: number;
  subjectBreakdown: Record<string, { blocks: number; minutes: number }>;
  procrastinationTrend: 'improving' | 'stable' | 'declining';
}

export interface PredictedPaper {
  title: string;
  subject: string;
  topic: string;
  timeAllowed: string;
  totalMarks: number;
  instructions: string[];
  sections: {
    title: string;
    description: string;
    questions: {
      number: number;
      text: string;
      marks: number;
      options?: string[];
      answer: string;
      explanation: string;
      probability?: number;
      keyConcept?: string;
      predictionReason?: string;
      repeatedYears?: string;
    }[];
  }[];
  bonusQuestions?: {
    number: number;
    text: string;
    marks: number;
    answer: string;
    explanation: string;
    combinedChapters: string[];
    pedagogyReason: string;
    repeatedYears?: string;
  }[];
}

export interface SchedulePreferences {
  startDate: string;
  endDate: string;
  dailyDurationMinutes: number;
  difficultyMix: 'easy' | 'mixed' | 'hard';
  autoBalance: boolean;
  focusTopic?: string;
  questionTarget?: number;
}

export * from './conceptMaster';


