export type JustOnePhase =
  | 'CLUE_HANDOFF'
  | 'CLUE'
  | 'WIPE'
  | 'GUESS_HANDOFF'
  | 'GUESS'
  | 'ROUND_RESULT'
  | 'GAME_OVER';

export type ClueOutcome = 'pending' | 'kept' | 'duplicate' | 'too_close';

export interface SecretWord {
  id: string;
  text: string;
}

export interface JustOneClue {
  playerId: string;
  text: string;
  normalized: string;
  outcome: ClueOutcome;
}

export interface JustOnePlayer {
  id: string;
  name: string;
  solves: number;
}

export interface JustOneConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  words?: SecretWord[];
}

export interface JustOneStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface JustOneLogEntry {
  word: string;
  guesserName: string;
  correct: boolean;
}

export interface JustOneGameState {
  players: JustOnePlayer[];
  currentRound: number;
  totalRounds: number;
  phase: JustOnePhase;
  clueIndex: number;
  guesserId: string;
  clueOrder: string[];
  word: SecretWord;
  clues: JustOneClue[];
  guess: string | null;
  correct: boolean | null;
  score: number;
  deck: string[];
  usedWordIds: string[];
  recycledDeck: boolean;
  log: JustOneLogEntry[];
  catalog: SecretWord[];
  config: JustOneStoredConfig;
  rng: () => number;
}

export interface JustOneNamedClue {
  playerName: string;
  text: string;
  reason: 'kept' | 'duplicate' | 'too_close';
}

export interface JustOnePublicView {
  phase: JustOnePhase;
  currentRound: number;
  totalRounds: number;
  score: number;
  activePlayer: { id: string; name: string } | null;
  guesserName: string;
  clueNumber: number;
  clueCount: number;
  secretWord: string | null;
  guesserClues: string[] | null;
  kept: JustOneNamedClue[] | null;
  removed: JustOneNamedClue[] | null;
  guess: string | null;
  correct: boolean | null;
  log: JustOneLogEntry[] | null;
  solves: { name: string; solves: number }[];
}
