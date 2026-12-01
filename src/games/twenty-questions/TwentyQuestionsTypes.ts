export type SecretCategory = 'PEOPLE' | 'PLACES' | 'THINGS';

export type TimerOption = 60 | 90 | 120;

export type Answer = 'YES' | 'NO';

export type TwentyQuestionsPhase =
  | 'HANDOFF'
  | 'PICK'
  | 'QUESTION'
  | 'GUESS'
  | 'FINAL_GUESS'
  | 'REVEAL'
  | 'GAME_OVER';

export interface Secret {
  id: string;
  category: SecretCategory;
  text: string;
}

export interface TwentyQuestionsPlayer {
  id: string;
  name: string;
  score: number;
  kept: number;
  solved: number;
}

export interface TwentyQuestionsConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  categories: SecretCategory[];
  timerSeconds: TimerOption;
  rng?: () => number;
  secrets?: Secret[];
}

export interface TwentyQuestionsStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  categories: SecretCategory[];
  timerSeconds: TimerOption;
}

export interface TwentyQuestionsGameState {
  players: TwentyQuestionsPlayer[];
  currentRound: number;
  totalRounds: number;
  keeperIndex: number;
  phase: TwentyQuestionsPhase;
  options: Secret[];
  secret: Secret | null;
  asked: number;
  answers: Answer[];
  solved: boolean | null;
  timerSeconds: number;
  timerRemaining: number;
  deck: string[];
  usedSecretIds: string[];
  recycledDeck: boolean;
  catalog: Secret[];
  config: TwentyQuestionsStoredConfig;
  rng: () => number;
}

export interface TwentyQuestionsLeaderboardEntry {
  id: string;
  name: string;
  score: number;
  rank: number;
}

export interface TwentyQuestionsPublicView {
  phase: TwentyQuestionsPhase;
  currentRound: number;
  totalRounds: number;
  keeper: { id: string; name: string };
  guesserNames: string[];
  options: Secret[];
  secret: Secret | null;
  asked: number;
  questionLimit: number;
  yesCount: number;
  noCount: number;
  answers: Answer[];
  solved: boolean | null;
  timerSeconds: number;
  timerRemaining: number;
  leaderboard: TwentyQuestionsLeaderboardEntry[];
  winners: TwentyQuestionsLeaderboardEntry[];
  anyoneScored: boolean;
}
