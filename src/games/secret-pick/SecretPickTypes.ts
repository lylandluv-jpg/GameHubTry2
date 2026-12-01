export type SecretPickPhase = 'PROMPT' | 'PICK' | 'COVER' | 'SPOTLIGHT' | 'GAME_OVER';

export interface SecretPrompt {
  id: string;
  text: string;
}

export interface SecretPlayer {
  id: string;
  name: string;
  points: number;
  drinks: number;
}

export interface SecretPickConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  prompts?: SecretPrompt[];
}

export interface SecretPickStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface SecretEdge {
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
}

export interface SecretMutual {
  aName: string;
  bName: string;
}

export interface SecretLogEntry {
  round: number;
  prompt: string;
  mutuals: SecretMutual[];
  peeks: number;
}

export interface SecretPickGameState {
  players: SecretPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: SecretPickPhase;
  prompt: SecretPrompt;
  pickerIndex: number;
  picks: Record<string, string>;
  peeked: SecretEdge[];
  deck: string[];
  usedPromptIds: string[];
  recycledDeck: boolean;
  log: SecretLogEntry[];
  catalog: SecretPrompt[];
  config: SecretPickStoredConfig;
  rng: () => number;
}

export interface SecretPickPublicView {
  phase: SecretPickPhase;
  currentRound: number;
  totalRounds: number;
  prompt: string | null;
  pickerName: string | null;
  options: { id: string; name: string }[];
  mutuals: SecretMutual[];
  hiddenCount: number;
  reveals: SecretEdge[];
  seats: { id: string; name: string; points: number; drinks: number }[];
  log: SecretLogEntry[] | null;
}
