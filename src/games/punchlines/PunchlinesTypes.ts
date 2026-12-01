export type PunchlinesPhase =
  | 'PROMPT'
  | 'WRITE_HANDOFF'
  | 'WRITE'
  | 'READ'
  | 'VOTE_HANDOFF'
  | 'VOTE'
  | 'RESULT'
  | 'GAME_OVER';

export interface PunchlinePrompt {
  id: string;
  text: string;
}

export interface PunchlineEntry {
  id: string;
  playerId: string;
  text: string;
}

export interface PunchlineBallot {
  voterId: string;
  answerId: string;
}

export interface PunchlinesPlayer {
  id: string;
  name: string;
  score: number;
}

export interface PunchlinesConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  rng?: () => number;
  prompts?: PunchlinePrompt[];
}

export interface PunchlinesStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
}

export interface PunchlinesGameState {
  players: PunchlinesPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: PunchlinesPhase;
  prompt: PunchlinePrompt | null;
  writerIndex: number;
  voterIndex: number;
  entries: PunchlineEntry[];
  ballots: PunchlineBallot[];
  deck: string[];
  usedPromptIds: string[];
  recycledDeck: boolean;
  catalog: PunchlinePrompt[];
  config: PunchlinesStoredConfig;
  rng: () => number;
}

export interface PunchlinesLeaderboardEntry {
  id: string;
  name: string;
  score: number;
  rank: number;
}

export interface PunchlinePublicAnswer {
  id: string;
  text: string;
  ownedByVoter: boolean;
  authorName: string | null;
  votes: number | null;
}

export interface PunchlinesPublicView {
  phase: PunchlinesPhase;
  currentRound: number;
  totalRounds: number;
  prompt: PunchlinePrompt | null;
  activePlayer: { id: string; name: string } | null;
  answers: PunchlinePublicAnswer[];
  characterLimit: number;
  leaderboard: PunchlinesLeaderboardEntry[];
  winners: PunchlinesLeaderboardEntry[];
  anyoneScored: boolean;
}
