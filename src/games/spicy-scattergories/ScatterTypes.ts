export type ScatterPhase = 'CARD' | 'ANSWER' | 'COVER' | 'SCORE' | 'GAME_OVER';

export type ScatterOutcome = 'unique' | 'duplicate' | 'invalid';

export interface ScatterCategory {
  id: string;
  text: string;
}

export interface ScatterPlayer {
  id: string;
  name: string;
  points: number;
  drinks: number;
}

export interface ScatterAnswer {
  playerId: string;
  raw: string;
  normalized: string;
  outcome: ScatterOutcome;
}

export interface ScatterCard {
  letter: string;
  categoryId: string;
}

export interface ScatterConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  categories?: ScatterCategory[];
  letters?: string[];
}

export interface ScatterStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface ScatterLogEntry {
  round: number;
  letter: string;
  category: string;
  uniques: number;
  duplicates: number;
}

export interface ScatterGameState {
  players: ScatterPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: ScatterPhase;
  card: ScatterCard;
  answerIndex: number;
  answers: ScatterAnswer[];
  categoryDeck: string[];
  letterDeck: string[];
  usedCategoryIds: string[];
  usedLetters: string[];
  recycledDeck: boolean;
  log: ScatterLogEntry[];
  categories: ScatterCategory[];
  letters: string[];
  config: ScatterStoredConfig;
  rng: () => number;
}

export interface ScatterScoreRow {
  name: string;
  answer: string;
  outcome: ScatterOutcome;
}

export interface ScatterPublicView {
  phase: ScatterPhase;
  currentRound: number;
  totalRounds: number;
  letter: string | null;
  category: string | null;
  thinkerName: string | null;
  seconds: number;
  rows: ScatterScoreRow[];
  seats: { id: string; name: string; points: number; drinks: number }[];
  log: ScatterLogEntry[] | null;
}
