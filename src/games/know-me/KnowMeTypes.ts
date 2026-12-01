export type KnowMePhase =
  | 'PREDICT_HANDOFF'
  | 'PREDICT'
  | 'SUBJECT_HANDOFF'
  | 'ANSWER'
  | 'REVEAL'
  | 'GAME_OVER';

export interface KnowMeOption {
  id: string;
  label: string;
}

export interface KnowMeQuestion {
  id: string;
  prompt: string;
  options: KnowMeOption[];
}

export interface KnowMePlayer {
  id: string;
  name: string;
  score: number;
}

export interface KnowMeGuess {
  playerId: string;
  optionId: string;
}

export interface KnowMeConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  questions?: KnowMeQuestion[];
}

export interface KnowMeStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface KnowMeLogEntry {
  round: number;
  subjectName: string;
  prompt: string;
  answer: string;
  hits: number;
  guesses: number;
}

export interface KnowMeGameState {
  players: KnowMePlayer[];
  currentRound: number;
  totalRounds: number;
  phase: KnowMePhase;
  subjectId: string;
  predictOrder: string[];
  predictIndex: number;
  question: KnowMeQuestion;
  guesses: KnowMeGuess[];
  answerOptionId: string | null;
  deck: string[];
  usedQuestionIds: string[];
  recycledDeck: boolean;
  log: KnowMeLogEntry[];
  catalog: KnowMeQuestion[];
  config: KnowMeStoredConfig;
  rng: () => number;
}

export interface KnowMeRevealGuess {
  playerName: string;
  label: string;
  hit: boolean;
}

export interface KnowMeStanding {
  name: string;
  score: number;
}

export interface KnowMePublicView {
  phase: KnowMePhase;
  currentRound: number;
  totalRounds: number;
  subjectName: string;
  activePlayer: { id: string; name: string } | null;
  guessNumber: number;
  guessCount: number;
  prompt: string | null;
  options: KnowMeOption[] | null;
  answerLabel: string | null;
  guesses: KnowMeRevealGuess[] | null;
  hits: number | null;
  standings: KnowMeStanding[];
  log: KnowMeLogEntry[] | null;
}
