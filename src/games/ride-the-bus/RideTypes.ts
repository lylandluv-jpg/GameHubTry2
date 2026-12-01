export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type CardColor = 'red' | 'black';
export type RideStage = 'COLOR' | 'RANK' | 'WINDOW' | 'SUIT';
export type RidePhase = 'HANDOFF' | 'GUESS' | 'PUSH' | 'RIDE_RESULT' | 'GAME_OVER';

export interface PlayingCard {
  id: string;
  rank: number;
  suit: Suit;
  label: string;
  color: CardColor;
}

export interface RidePlayer {
  id: string;
  name: string;
  rides: number;
}

export interface RideConfig {
  players: { id: string; name: string }[];
  totalRides: number;
  rng?: () => number;
  deck?: PlayingCard[];
}

export interface RideStoredConfig {
  players: { id: string; name: string }[];
  totalRides: number;
}

export interface RideLogEntry {
  ride: number;
  riderName: string;
  completed: boolean;
  fellAt: RideStage | null;
  cards: string[];
}

export interface RideGameState {
  players: RidePlayer[];
  rideNumber: number;
  totalRides: number;
  phase: RidePhase;
  riderId: string;
  stage: RideStage;
  choice: string | null;
  shown: PlayingCard[];
  lastCard: PlayingCard | null;
  correct: boolean | null;
  deck: PlayingCard[];
  buried: string[];
  log: RideLogEntry[];
  catalog: PlayingCard[];
  preserveOrder: boolean;
  config: RideStoredConfig;
  rng: () => number;
}

export interface RideChoice {
  id: string;
  label: string;
}

export interface RideCardView {
  label: string;
  color: CardColor;
}

export interface RideStanding {
  name: string;
  rides: number;
}

export interface RidePublicView {
  phase: RidePhase;
  rideNumber: number;
  totalRides: number;
  riderName: string;
  cardNumber: number;
  stage: RideStage | null;
  stageLabel: string | null;
  prompt: string | null;
  cards: RideCardView[];
  lastCard: RideCardView | null;
  choices: RideChoice[] | null;
  correct: boolean | null;
  completed: boolean | null;
  fellAt: string | null;
  standings: RideStanding[];
  log: RideLogEntry[] | null;
}
