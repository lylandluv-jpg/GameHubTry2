export type FirstToFivePhase = 'RACE' | 'CONFIRM' | 'ROUND_RESULT' | 'GAME_OVER';

export type FirstToFiveOutcome = 'scored' | 'wash' | 'skipped';

export interface FirstToFiveTopic {
  id: string;
  text: string;
}

export interface FirstToFivePlayer {
  id: string;
  name: string;
  score: number;
}

export interface FirstToFiveConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  topics?: FirstToFiveTopic[];
}

export interface FirstToFiveStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface FirstToFiveLogEntry {
  round: number;
  topic: string;
  outcome: FirstToFiveOutcome;
  scorerName: string | null;
}

export interface FirstToFiveGameState {
  players: FirstToFivePlayer[];
  currentRound: number;
  totalRounds: number;
  phase: FirstToFivePhase;
  topic: FirstToFiveTopic;
  claimantId: string | null;
  lockedOutIds: string[];
  outcome: FirstToFiveOutcome | null;
  scorerId: string | null;
  deck: string[];
  usedTopicIds: string[];
  recycledDeck: boolean;
  log: FirstToFiveLogEntry[];
  catalog: FirstToFiveTopic[];
  config: FirstToFiveStoredConfig;
  rng: () => number;
}

export interface FirstToFiveBuzzer {
  id: string;
  name: string;
  score: number;
  locked: boolean;
}

export interface FirstToFiveStanding {
  name: string;
  score: number;
}

export interface FirstToFivePublicView {
  phase: FirstToFivePhase;
  currentRound: number;
  totalRounds: number;
  target: number;
  topic: string | null;
  claimantName: string | null;
  buzzers: FirstToFiveBuzzer[];
  outcome: FirstToFiveOutcome | null;
  scorerName: string | null;
  standings: FirstToFiveStanding[];
  winners: string[];
  log: FirstToFiveLogEntry[] | null;
}
