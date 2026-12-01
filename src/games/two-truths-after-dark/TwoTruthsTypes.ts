export type TwoTruthsPhase =
  | 'STORY_HANDOFF'
  | 'COMPOSE'
  | 'READ_ALOUD'
  | 'GUESS_HANDOFF'
  | 'GUESS'
  | 'REVEAL'
  | 'GAME_OVER';

export interface TwoTruthsPlayer {
  id: string;
  name: string;
  drinks: number;
}

export interface TwoTruthsGuess {
  playerId: string;
  statementIndex: number;
}

export interface TwoTruthsConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface TwoTruthsStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface TwoTruthsLogEntry {
  round: number;
  storytellerName: string;
  statements: string[];
  lieIndex: number;
  roomCaughtLie: boolean;
  wrongGuessers: string[];
}

export interface TwoTruthsGameState {
  players: TwoTruthsPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: TwoTruthsPhase;
  storytellerId: string;
  statements: string[];
  lieIndex: number | null;
  guessOrder: string[];
  guessIndex: number;
  guesses: TwoTruthsGuess[];
  log: TwoTruthsLogEntry[];
  config: TwoTruthsStoredConfig;
}

export interface TwoTruthsStatementView {
  index: number;
  label: string;
  text: string;
}

export interface TwoTruthsGuessResult {
  playerName: string;
  pickedIndex: number;
  pickedLabel: string;
  correct: boolean;
}

export interface TwoTruthsPublicView {
  phase: TwoTruthsPhase;
  currentRound: number;
  totalRounds: number;
  storytellerName: string;
  activePlayer: { id: string; name: string } | null;
  guessNumber: number;
  guessCount: number;
  statements: TwoTruthsStatementView[] | null;
  composePlaceholders: string[] | null;
  guessResults: TwoTruthsGuessResult[] | null;
  lieIndex: number | null;
  lieLabel: string | null;
  storytellerDrinks: boolean | null;
  standings: { name: string; drinks: number }[];
  log: TwoTruthsLogEntry[] | null;
}