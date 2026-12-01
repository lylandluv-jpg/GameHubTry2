export type RankTheRoomPhase = 'RANK_HANDOFF' | 'RANK' | 'REVEAL' | 'GAME_OVER';

export interface RankTheRoomPrompt {
  id: string;
  text: string;
}

export interface RankTheRoomPlayer {
  id: string;
  name: string;
}

export interface RankTheRoomRanking {
  playerId: string;
  order: string[];
}

export interface RankTheRoomConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  prompts?: RankTheRoomPrompt[];
}

export interface RankTheRoomStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface RankTheRoomLogEntry {
  round: number;
  prompt: string;
  unanimousSpots: number;
  splitSpots: number;
}

export interface RankTheRoomGameState {
  players: RankTheRoomPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: RankTheRoomPhase;
  prompt: RankTheRoomPrompt;
  rankOrder: string[];
  rankIndex: number;
  rankStep: number;
  currentOrder: string[];
  rankings: RankTheRoomRanking[];
  deck: string[];
  usedPromptIds: string[];
  recycledDeck: boolean;
  log: RankTheRoomLogEntry[];
  catalog: RankTheRoomPrompt[];
  config: RankTheRoomStoredConfig;
  rng: () => number;
}

export interface RankTheRoomSlotSplit {
  name: string;
  votes: number;
}

export interface RankTheRoomSlot {
  position: number;
  label: string;
  leaderName: string | null;
  votes: number;
  total: number;
  unanimous: boolean;
  split: boolean;
  runners: RankTheRoomSlotSplit[];
}

export interface RankTheRoomPublicView {
  phase: RankTheRoomPhase;
  currentRound: number;
  totalRounds: number;
  prompt: string | null;
  activePlayer: { id: string; name: string } | null;
  rankNumber: number;
  rankCount: number;
  pickLabel: string | null;
  choices: { id: string; name: string }[];
  slots: RankTheRoomSlot[] | null;
  log: RankTheRoomLogEntry[] | null;
}