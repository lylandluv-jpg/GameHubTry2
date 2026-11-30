export type CoupleDifficulty = 'FUN' | 'ROMANTIC' | 'UNCENSORED';

export type GamePhase =
  | 'RULES'
  | 'SETUP'
  | 'PARTNER_A'
  | 'HANDOFF'
  | 'PARTNER_B'
  | 'REVEAL'
  | 'RESULTS';

export type EnginePhase = 'PARTNER_A' | 'HANDOFF' | 'PARTNER_B' | 'REVEAL' | 'RESULTS';

export type AnsweringStatus = 'ANSWERING' | 'READY';

export interface CoupleQuestionOption {
  id: string;
  label: string;
}

export interface CoupleQuestion {
  id: string;
  category: string;
  difficulty: CoupleDifficulty;
  text: string;
  type: 'TEXT' | 'MULTIPLE_CHOICE';
  options?: CoupleQuestionOption[];
}

export interface CouplesGameConfig {
  partnerA: string;
  partnerB: string;
  difficulties: CoupleDifficulty[];
  questionCount: number;
  shuffle?: boolean;
  allowSkip?: boolean;
  allowManualOverride?: boolean;
  showDetailedResults?: boolean;
  soundEnabled?: boolean;
  hapticsEnabled?: boolean;
  rng?: () => number;
}

export interface ResolvedCouplesConfig {
  partnerA: string;
  partnerB: string;
  difficulties: CoupleDifficulty[];
  questionCount: number;
  shuffle: boolean;
  allowSkip: boolean;
  allowManualOverride: boolean;
  showDetailedResults: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  rng: () => number;
}

export interface StoredAnswer {
  skipped: boolean;
  optionId: string | null;
  text: string | null;
}

export interface AnswerComparison {
  questionId: string;
  question: CoupleQuestion;
  partnerADisplay: string | null;
  partnerBDisplay: string | null;
  skipped: boolean;
  isMatch: boolean;
  overridden: boolean;
}

export interface MatchStatistics {
  totalQuestions: number;
  matches: number;
  mismatches: number;
  skipped: number;
  eligible: number;
  percentage: number | null;
}

export interface CompatibilityScore {
  percentage: number | null;
  title: string | null;
  message: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  score: number;
  compatibility: number | null;
}

export interface AnsweringSnapshot {
  phase: 'PARTNER_A' | 'PARTNER_B';
  status: AnsweringStatus;
  partnerAName: string;
  partnerBName: string;
  questionCount: number;
  currentQuestionIndex: number;
  currentQuestion: CoupleQuestion | null;
  currentAnswer: StoredAnswer | null;
  allowSkip: boolean;
  allowManualOverride: boolean;
  showDetailedResults: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  difficulties: CoupleDifficulty[];
}

export interface HandoffSnapshot {
  phase: 'HANDOFF';
  partnerAName: string;
  partnerBName: string;
  questionCount: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

export interface RevealSnapshot {
  phase: 'REVEAL' | 'RESULTS';
  partnerAName: string;
  partnerBName: string;
  questionCount: number;
  revealQuestionIndex: number;
  currentComparison: AnswerComparison | null;
  comparisons: AnswerComparison[];
  statistics: MatchStatistics;
  compatibility: CompatibilityScore;
  leaderboard: LeaderboardEntry[];
  allowManualOverride: boolean;
  showDetailedResults: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  streak: number;
}

export type CouplesSnapshot = AnsweringSnapshot | HandoffSnapshot | RevealSnapshot;

export const MIN_QUESTION_COUNT = 5;
export const MAX_QUESTION_COUNT = 30;
export const DEFAULT_QUESTION_COUNT = 10;

export const DIFFICULTY_ORDER: CoupleDifficulty[] = ['FUN', 'ROMANTIC', 'UNCENSORED'];

export const DIFFICULTY_LABELS: Record<CoupleDifficulty, string> = {
  FUN: 'Fun & Personal',
  ROMANTIC: 'Romantic & Flirty',
  UNCENSORED: 'Uncensored (18+)'
};
