export type MostLikelyToDrinkPhase = 'POINT' | 'PENALTY' | 'GAME_OVER';

export interface MostLikelyToDrinkPrompt {
  id: string;
  text: string;
  sips: number;
}

export interface MostLikelyToDrinkPlayer {
  id: string;
  name: string;
  drinks: number;
}

export interface MostLikelyToDrinkConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  prompts?: MostLikelyToDrinkPrompt[];
}

export interface MostLikelyToDrinkStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface MostLikelyToDrinkLogEntry {
  round: number;
  prompt: string;
  playerName: string;
  sips: number;
  taken: boolean;
}

export interface MostLikelyToDrinkGameState {
  players: MostLikelyToDrinkPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: MostLikelyToDrinkPhase;
  prompt: MostLikelyToDrinkPrompt;
  chosenId: string | null;
  deck: string[];
  usedPromptIds: string[];
  recycledDeck: boolean;
  log: MostLikelyToDrinkLogEntry[];
  catalog: MostLikelyToDrinkPrompt[];
  config: MostLikelyToDrinkStoredConfig;
  rng: () => number;
}

export interface MostLikelyToDrinkSeat {
  id: string;
  name: string;
  drinks: number;
}

export interface MostLikelyToDrinkPublicView {
  phase: MostLikelyToDrinkPhase;
  currentRound: number;
  totalRounds: number;
  prompt: string | null;
  sips: number | null;
  penaltyLabel: string | null;
  chosenName: string | null;
  seats: MostLikelyToDrinkSeat[];
  tally: MostLikelyToDrinkSeat[];
  spotlight: string[];
  log: MostLikelyToDrinkLogEntry[] | null;
}
