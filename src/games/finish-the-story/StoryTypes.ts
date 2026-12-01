export type StoryPhase = 'HANDOFF' | 'WRITE' | 'READ';

export interface StorySeed {
  id: string;
  text: string;
}

export interface StoryLine {
  playerId: string | null;
  author: string;
  text: string;
}

export interface StoryPlayer {
  id: string;
  name: string;
}

export interface StoryConfig {
  players: { id: string; name: string }[];
  laps: number;
  rng?: () => number;
  seeds?: StorySeed[];
}

export interface StoryStoredConfig {
  players: { id: string; name: string }[];
  laps: number;
}

export interface StoryGameState {
  players: StoryPlayer[];
  lines: StoryLine[];
  turnIndex: number;
  totalTurns: number;
  phase: StoryPhase;
  seed: StorySeed;
  deck: string[];
  usedSeedIds: string[];
  catalog: StorySeed[];
  config: StoryStoredConfig;
  rng: () => number;
}

export interface StoryPublicView {
  phase: StoryPhase;
  activePlayer: { id: string; name: string } | null;
  turnNumber: number;
  totalTurns: number;
  laps: number;
  lines: StoryLine[];
  story: string;
}
