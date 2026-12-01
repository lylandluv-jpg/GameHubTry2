export type SevenSecondPhase = 'BRIEF' | 'TIMER' | 'VOTE' | 'RESULT' | 'GAME_OVER';

export type TensionVerdict = 'pass' | 'fail';

export interface TensionChallenge {
  id: string;
  text: string;
}

export interface TensionPlayer {
  id: string;
  name: string;
  points: number;
  drinks: number;
}

export interface SevenSecondConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  challenges?: TensionChallenge[];
}

export interface SevenSecondStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface TensionLogEntry {
  round: number;
  pair: [string, string];
  challenge: string;
  passed: boolean;
  passVotes: number;
  failVotes: number;
}

export interface SevenSecondGameState {
  players: TensionPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: SevenSecondPhase;
  pair: [string, string];
  challenge: TensionChallenge;
  voterIds: string[];
  voterIndex: number;
  votes: Record<string, TensionVerdict>;
  passed: boolean | null;
  deck: string[];
  usedChallengeIds: string[];
  recycledDeck: boolean;
  log: TensionLogEntry[];
  catalog: TensionChallenge[];
  config: SevenSecondStoredConfig;
  rng: () => number;
}

export interface SevenSecondPublicView {
  phase: SevenSecondPhase;
  currentRound: number;
  totalRounds: number;
  seconds: number;
  pairNames: [string, string] | null;
  challenge: string | null;
  voterName: string | null;
  passVotes: number;
  failVotes: number;
  passed: boolean | null;
  seats: { id: string; name: string; points: number; drinks: number }[];
  log: TensionLogEntry[] | null;
}
