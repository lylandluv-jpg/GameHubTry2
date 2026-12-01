export type CaptionSource = 'emoji' | 'photo';

export type CaptionPhase =
  | 'SCENE'
  | 'WRITE_HANDOFF'
  | 'WRITE'
  | 'READ'
  | 'VOTE_HANDOFF'
  | 'VOTE'
  | 'RESULT'
  | 'GAME_OVER';

export interface CaptionScene {
  id: string;
  emojis: string;
  setting: string;
  source: CaptionSource;
}

export interface CaptionEntry {
  id: string;
  playerId: string;
  text: string;
}

export interface CaptionBallot {
  voterId: string;
  captionId: string;
}

export interface CaptionPlayer {
  id: string;
  name: string;
  score: number;
}

export interface CaptionThisConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  source: CaptionSource;
  rng?: () => number;
  scenes?: CaptionScene[];
}

export interface CaptionThisStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  source: CaptionSource;
}

export interface CaptionThisGameState {
  players: CaptionPlayer[];
  currentRound: number;
  totalRounds: number;
  source: CaptionSource;
  phase: CaptionPhase;
  scene: CaptionScene;
  writerIndex: number;
  voterIndex: number;
  entries: CaptionEntry[];
  ballots: CaptionBallot[];
  deck: string[];
  usedSceneIds: string[];
  catalog: CaptionScene[];
  config: CaptionThisStoredConfig;
  rng: () => number;
}

export interface CaptionLeaderboardEntry {
  id: string;
  name: string;
  score: number;
  rank: number;
}

export interface CaptionPublicEntry {
  id: string;
  text: string;
  ownedByVoter: boolean;
  authorName: string | null;
  votes: number | null;
}

export interface CaptionThisPublicView {
  phase: CaptionPhase;
  source: CaptionSource;
  currentRound: number;
  totalRounds: number;
  scene: CaptionScene;
  activePlayer: { id: string; name: string } | null;
  captions: CaptionPublicEntry[];
  characterLimit: number;
  leaderboard: CaptionLeaderboardEntry[];
  winners: CaptionLeaderboardEntry[];
  anyoneScored: boolean;
}
