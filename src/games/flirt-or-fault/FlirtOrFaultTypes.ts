export type FlirtOrFaultPhase = 'PERFORMER_HANDOFF' | 'DELIVER' | 'RESULT' | 'GAME_OVER';

export interface FlirtOrFaultLine {
  id: string;
  text: string;
  sips: number;
}

export interface FlirtOrFaultPlayer {
  id: string;
  name: string;
  drinks: number;
}

export interface FlirtOrFaultConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  lines?: FlirtOrFaultLine[];
}

export interface FlirtOrFaultStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface FlirtOrFaultLogEntry {
  round: number;
  line: string;
  performerName: string;
  targetName: string | null;
  drank: boolean;
  sips: number;
}

export interface FlirtOrFaultGameState {
  players: FlirtOrFaultPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: FlirtOrFaultPhase;
  performerId: string;
  line: FlirtOrFaultLine;
  targetId: string | null;
  drank: boolean;
  deck: string[];
  usedLineIds: string[];
  recycledDeck: boolean;
  log: FlirtOrFaultLogEntry[];
  catalog: FlirtOrFaultLine[];
  config: FlirtOrFaultStoredConfig;
  rng: () => number;
}

export interface FlirtOrFaultPublicView {
  phase: FlirtOrFaultPhase;
  currentRound: number;
  totalRounds: number;
  performerName: string;
  line: string | null;
  optOutSips: number | null;
  targetName: string | null;
  drank: boolean | null;
  seats: { id: string; name: string; drinks: number }[];
  log: FlirtOrFaultLogEntry[] | null;
}