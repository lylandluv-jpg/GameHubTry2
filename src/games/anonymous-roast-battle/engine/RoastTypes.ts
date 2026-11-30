export type RoastDifficulty = 'FRIENDLY' | 'SAVAGE' | 'UNCENSORED';

export type RoastPhase =
  | 'ROUND_INTRO'
  | 'SUBMISSION_HANDOFF'
  | 'SUBMISSION'
  | 'REVEAL_INTRO'
  | 'REVEAL'
  | 'VOTING_HANDOFF'
  | 'VOTING'
  | 'RESULTS'
  | 'GAME_OVER';

export interface RoastPrompt {
  id: string;
  category: string;
  difficulty: RoastDifficulty;
  text: string;
}

export interface RoastScoringRules {
  winnerPoints: number;
  secondPoints: number;
  participationPoints: number;
}

export interface RoastPlayerInput {
  id: string;
  name: string;
}

export interface RoastGameConfig {
  players: RoastPlayerInput[];
  totalRounds: number;
  difficulties: RoastDifficulty[];
  characterLimit: number;
  allowSkip: boolean;
  guestCanVote: boolean;
  guestCanSubmit: boolean;
  revealIdentities: boolean;
  scoring: RoastScoringRules;
  rng?: () => number;
  now?: () => number;
}

export interface AnonymousSubmission {
  id: string;
  roundId: string;
  authorId: string;
  content: string;
  submittedAt: number;
  isSkipped: boolean;
}

export interface AnonymousRevealEntry {
  anonymousId: string;
  content: string;
  displayOrder: number;
}

export interface RoastVote {
  voterId: string;
  submissionId: string;
  roundId: string;
}

export interface PublicPlayer {
  id: string;
  name: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  winningRoasts: number;
  rank: number;
}

export interface RevealedRoast {
  anonymousId: string;
  content: string;
  displayOrder: number;
  votes: number;
  points: number;
  isWinner: boolean;
  isSkipped: boolean;
  authorId?: string;
  authorName?: string;
}

export interface RoundResults {
  round: number;
  totalRounds: number;
  guestName: string;
  promptText: string;
  identitiesRevealed: boolean;
  entries: RevealedRoast[];
  winnerNames: string[];
  leaderboard: LeaderboardEntry[];
}

export interface GuestHistoryEntry {
  round: number;
  name: string;
}

interface RoundIntroSnapshot {
  phase: 'ROUND_INTRO';
  round: number;
  totalRounds: number;
  players: PublicPlayer[];
  guestId: string;
  guestName: string;
  guestCanSubmit: boolean;
  guestCanVote: boolean;
  standings: { name: string; score: number }[];
}

interface SubmissionHandoffSnapshot {
  phase: 'SUBMISSION_HANDOFF';
  playerId: string;
  playerName: string;
  round: number;
  totalRounds: number;
  position: number;
  totalSubmitters: number;
  guestName: string;
}

interface SubmissionSnapshot {
  phase: 'SUBMISSION';
  playerId: string;
  playerName: string;
  guestName: string;
  round: number;
  totalRounds: number;
  promptText: string;
  characterLimit: number;
  allowSkip: boolean;
}

interface RevealIntroSnapshot {
  phase: 'REVEAL_INTRO';
  round: number;
  totalRounds: number;
  count: number;
  promptText: string;
}

interface RevealSnapshot {
  phase: 'REVEAL';
  round: number;
  totalRounds: number;
  entry: AnonymousRevealEntry;
  index: number;
  total: number;
  promptText: string;
  heated: boolean;
}

interface VotingHandoffSnapshot {
  phase: 'VOTING_HANDOFF';
  playerId: string;
  playerName: string;
  round: number;
  totalRounds: number;
  position: number;
  totalVoters: number;
}

interface VotingSnapshot {
  phase: 'VOTING';
  voterId: string;
  voterName: string;
  round: number;
  totalRounds: number;
  entries: AnonymousRevealEntry[];
}

interface ResultsSnapshot extends RoundResults {
  phase: 'RESULTS';
}

interface GameOverSnapshot {
  phase: 'GAME_OVER';
  winners: LeaderboardEntry[];
  leaderboard: LeaderboardEntry[];
  guestHistory: GuestHistoryEntry[];
}

export type RoastSnapshot =
  | RoundIntroSnapshot
  | SubmissionHandoffSnapshot
  | SubmissionSnapshot
  | RevealIntroSnapshot
  | RevealSnapshot
  | VotingHandoffSnapshot
  | VotingSnapshot
  | ResultsSnapshot
  | GameOverSnapshot;

export const ROAST_DIFFICULTIES: readonly RoastDifficulty[] = ['FRIENDLY', 'SAVAGE', 'UNCENSORED'];

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 16;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 20;
export const DEFAULT_ROUNDS = 5;
export const DEFAULT_CHARACTER_LIMIT = 200;
export const MIN_CHARACTER_LIMIT = 40;
export const MAX_CHARACTER_LIMIT = 300;

export const DEFAULT_SCORING: RoastScoringRules = {
  winnerPoints: 3,
  secondPoints: 2,
  participationPoints: 1
};
