export type RedFlagPhase =
  | 'DATES'
  | 'WRITE_HANDOFF'
  | 'WRITE'
  | 'VOTE_HANDOFF'
  | 'VOTE'
  | 'RESULT'
  | 'GAME_OVER';

export interface DateIdea {
  id: string;
  text: string;
}

export interface Dealbreaker {
  id: string;
  playerId: string;
  dateId: string;
  text: string;
}

export interface DateVote {
  voterId: string;
  dateId: string;
}

export interface RedFlagPlayer {
  id: string;
  name: string;
  score: number;
}

export interface RedFlagConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  dates?: DateIdea[];
}

export interface RedFlagStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface RedFlagGameState {
  players: RedFlagPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: RedFlagPhase;
  dates: DateIdea[];
  writerIndex: number;
  voterIndex: number;
  flags: Dealbreaker[];
  ballots: DateVote[];
  chosenDateId: string | null;
  deck: string[];
  usedDateIds: string[];
  recycledDeck: boolean;
  catalog: DateIdea[];
  config: RedFlagStoredConfig;
  rng: () => number;
}

export interface RedFlagLeaderboardEntry {
  id: string;
  name: string;
  score: number;
  rank: number;
}

export interface PublicDealbreaker {
  id: string;
  text: string;
  authorName: string | null;
}

export interface PublicDate {
  id: string;
  text: string;
  flags: PublicDealbreaker[];
  votes: number | null;
  chosen: boolean;
}

export interface RedFlagPublicView {
  phase: RedFlagPhase;
  currentRound: number;
  totalRounds: number;
  dates: PublicDate[];
  activePlayer: { id: string; name: string } | null;
  characterLimit: number;
  tied: boolean;
  leaderboard: RedFlagLeaderboardEntry[];
  winners: RedFlagLeaderboardEntry[];
  anyoneScored: boolean;
}
