export type RapidFireDifficulty = 'FUN' | 'SPICY' | 'EXTREME';

export type RapidFirePhase =
  | 'HANDOFF'
  | 'COUNTDOWN'
  | 'RESULT'
  | 'ROUND_COMPLETE'
  | 'GAME_OVER';

export type RapidFireResult = 'SUCCESS' | 'FAILED' | 'SKIPPED' | null;

export type RapidFireEndReason = 'ROUNDS' | 'LAST_STANDING' | null;

export type RapidFireTimerOption = 5 | 7 | 10;

export interface RapidFirePrompt {
  id: string;
  category: string;
  difficulty: RapidFireDifficulty;
  text: string;
  answersRequired: number;
  points: number;
}

export interface RapidFirePlayer {
  id: string;
  name: string;
  score: number;
  successfulRounds: number;
  failedRounds: number;
  consecutiveFails: number;
  eliminated: boolean;
  skipsRemaining: number;
}

export interface RapidFireConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  difficulties: RapidFireDifficulty[];
  timerDuration: RapidFireTimerOption;
  noRepeats: boolean;
  doublePoints: boolean;
  suddenDeath: boolean;
  skipEnabled: boolean;
  rng?: () => number;
}

export interface RapidFireStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  difficulties: RapidFireDifficulty[];
  timerDuration: RapidFireTimerOption;
  noRepeats: boolean;
  doublePoints: boolean;
  suddenDeath: boolean;
  skipEnabled: boolean;
}

export interface RapidFireGameState {
  players: RapidFirePlayer[];
  currentPlayerIndex: number;
  currentRound: number;
  totalRounds: number;
  selectedPrompt: RapidFirePrompt | null;
  timerDuration: number;
  timerValue: number;
  gamePhase: RapidFirePhase;
  result: RapidFireResult;
  pointsOnOffer: number;
  pointsAwarded: number;
  doublePointsActive: boolean;
  timerExpired: boolean;
  turnStarted: boolean;
  turnId: number;
  resultSubmitted: boolean;
  awardedThisTurn: boolean;
  paused: boolean;
  pendingElimination: boolean;
  endReason: RapidFireEndReason;
  deck: string[];
  usedPromptIds: string[];
  recycledDeck: boolean;
  config: RapidFireStoredConfig;
  rng: () => number;
}

export interface RapidFireLeaderboardEntry {
  id: string;
  name: string;
  score: number;
  rank: number;
  eliminated: boolean;
}

export interface RapidFireTimerConfig {
  duration: number;
  onTick?: (remaining: number) => void;
  onComplete: () => void;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimer?: (id: ReturnType<typeof setTimeout>) => void;
  tickInterval?: number;
}
