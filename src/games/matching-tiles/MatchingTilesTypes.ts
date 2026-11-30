export type ChallengeDifficulty = 'FLIRTY' | 'SPICY' | 'EXTREME';

export type MatchingTilesPhase =
  | 'PLAYING'
  | 'CHECKING_MATCH'
  | 'CHALLENGE_SELECTION'
  | 'CHALLENGE_ASSIGNED'
  | 'CHALLENGE_ACTIVE'
  | 'ROUND_COMPLETE'
  | 'GAME_OVER';

export interface Challenge {
  id: string;
  category: string;
  difficulty: ChallengeDifficulty;
  text: string;
}

export interface Tile {
  id: string;
  pairId: string;
  symbol: string;
  matched: boolean;
}

export interface MatchingPlayer {
  id: string;
  name: string;
  matches: number;
}

export interface MatchingTilesConfig {
  players: { id: string; name: string }[];
  pairCount: number;
  difficulties: ChallengeDifficulty[];
  rng?: () => number;
}

export interface MatchingTilesState {
  phase: MatchingTilesPhase;
  tiles: Tile[];
  players: MatchingPlayer[];
  currentPlayerIndex: number;
  firstTileId: string | null;
  secondTileId: string | null;
  currentChallenge: Challenge | null;
  assigneeId: string | null;
  usedChallengeIds: string[];
  config: {
    players: { id: string; name: string }[];
    pairCount: number;
    difficulties: ChallengeDifficulty[];
  };
}

export interface GameProgress {
  matchesFound: number;
  totalPairs: number;
  pairsRemaining: number;
  percent: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  matches: number;
  rank: number;
}
