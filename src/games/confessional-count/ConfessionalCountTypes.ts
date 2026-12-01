export type ConfessionalCountPhase =
  | 'ANSWER_HANDOFF'
  | 'ANSWER'
  | 'TALLY'
  | 'REVEAL_PENALTY'
  | 'REVEAL'
  | 'GAME_OVER';

export interface ConfessionalCountQuestion {
  id: string;
  text: string;
}

export interface ConfessionalCountPlayer {
  id: string;
  name: string;
  penaltyDrinks: number;
}

export interface ConfessionalCountAnswer {
  playerId: string;
  yes: boolean;
}

export interface ConfessionalCountConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  questions?: ConfessionalCountQuestion[];
}

export interface ConfessionalCountStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface ConfessionalCountLogEntry {
  round: number;
  question: string;
  yesCount: number;
  noCount: number;
  revealed: boolean;
  payerName: string | null;
}

export interface ConfessionalCountGameState {
  players: ConfessionalCountPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: ConfessionalCountPhase;
  question: ConfessionalCountQuestion;
  answerOrder: string[];
  answerIndex: number;
  answers: ConfessionalCountAnswer[];
  revealPayerId: string | null;
  deck: string[];
  usedQuestionIds: string[];
  recycledDeck: boolean;
  log: ConfessionalCountLogEntry[];
  catalog: ConfessionalCountQuestion[];
  config: ConfessionalCountStoredConfig;
  rng: () => number;
}

export interface ConfessionalCountRevealName {
  name: string;
  yes: boolean;
}

export interface ConfessionalCountPublicView {
  phase: ConfessionalCountPhase;
  currentRound: number;
  totalRounds: number;
  question: string | null;
  activePlayer: { id: string; name: string } | null;
  answerNumber: number;
  answerCount: number;
  yesCount: number | null;
  noCount: number | null;
  revealPenaltySips: number;
  payerName: string | null;
  revealedNames: ConfessionalCountRevealName[] | null;
  seats: { id: string; name: string; penaltyDrinks: number }[];
  tally: { name: string; penaltyDrinks: number }[];
  log: ConfessionalCountLogEntry[] | null;
}