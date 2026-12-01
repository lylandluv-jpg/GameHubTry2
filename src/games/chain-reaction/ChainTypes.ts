export type ChainPhase = 'TURN' | 'ROUND_RESULT' | 'GAME_OVER';

export type ChainOutcome = 'repeat' | 'stall';

export interface ChainWord {
  id: string;
  text: string;
}

export interface ChainLink {
  word: string;
  key: string;
  playerId: string | null;
}

export interface ChainPlayer {
  id: string;
  name: string;
  score: number;
}

export interface ChainConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  words?: ChainWord[];
}

export interface ChainStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface ChainLogEntry {
  round: number;
  starter: string;
  chain: string[];
  outcome: ChainOutcome;
  loserName: string;
}

export interface ChainGameState {
  players: ChainPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: ChainPhase;
  starter: ChainWord;
  links: ChainLink[];
  activeIndex: number;
  outcome: ChainOutcome | null;
  loserId: string | null;
  failedWord: string | null;
  deck: string[];
  usedWordIds: string[];
  recycledDeck: boolean;
  log: ChainLogEntry[];
  catalog: ChainWord[];
  config: ChainStoredConfig;
  rng: () => number;
}

export interface ChainPublicLink {
  word: string;
  playerName: string | null;
}

export interface ChainStanding {
  name: string;
  score: number;
}

export interface ChainPublicView {
  phase: ChainPhase;
  currentRound: number;
  totalRounds: number;
  limitMs: number;
  starter: string | null;
  chain: ChainPublicLink[];
  lastWord: string | null;
  activePlayerId: string | null;
  activePlayerName: string | null;
  outcome: ChainOutcome | null;
  loserName: string | null;
  failedWord: string | null;
  standings: ChainStanding[];
  winners: string[];
  log: ChainLogEntry[] | null;
}
