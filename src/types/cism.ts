export type DomainId = 1 | 2 | 3 | 4;

export type ConfidenceLevel = 'low' | 'med' | 'high';

export type CardMasteryStatus = 'mastered' | 'review';

export type StudioTab = 'dashboard' | 'practice' | 'flashcards' | 'mock' | 'radar';

export type PracticeStatusFilter =
  | 'all'
  | 'unanswered'
  | 'missed'
  | 'blindspot'
  | 'flagged';

export interface DomainMeta {
  id: DomainId;
  name: string;
  full: string;
  weightLabel: string;
  weightRatio: number;
  dot: string;
  color: string;
  bg: string;
  text: string;
  border: string;
  bar: string;
}

export interface CismQuestion {
  id: string;
  domain: DomainId;
  topic: string;
  q: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  whyRight: string;
  whyWrong: string[];
  source?: 'seed' | 'custom' | 'ai';
}

export interface CismFlashcard {
  id: string;
  domain: DomainId;
  q: string;
  a: string;
  mindset: string;
  source?: 'seed' | 'custom' | 'ai';
}

export interface AnswerRecord {
  selected: number;
  correct: boolean;
  confidence: ConfidenceLevel;
  ts: string;
  day: string;
}

export interface MockExamItemResult {
  questionId: string;
  domain: DomainId;
  selected: number | null;
  correctAnswer: number;
  correct: boolean;
}

export interface MockExamRecord {
  id: string;
  date: string;
  total: number;
  correct: number;
  pct: number;
  byDomain: Record<DomainId, [number, number]>;
  items?: MockExamItemResult[];
}

export interface StudyStreak {
  count: number;
  lastDay: string | null;
}

export interface StudioState {
  answers: Record<string, AnswerRecord>;
  flagged: Record<string, boolean>;
  cardMastery: Record<string, CardMasteryStatus>;
  mockHistory: MockExamRecord[];
  customQuestions: CismQuestion[];
  streak: StudyStreak;
}
