export type HotTakesHeat = 'MILD' | 'SPICY' | 'UNCENSORED';

export type HotTakesSide = 'AGREE' | 'DISAGREE';

export type HotTakesSplit = 'MINORITY' | 'DEADLOCK' | 'UNANIMOUS';

export type HotTakesPhase =
  | 'REVEAL'
  | 'VOTE_HANDOFF'
  | 'VOTE'
  | 'SPLIT'
  | 'DEFEND_HANDOFF'
  | 'DEFEND'
  | 'JUDGE_HANDOFF'
  | 'JUDGE'
  | 'ROUND_RESULT'
  | 'GAME_OVER';

export interface HotTake {
  id: string;
  heat: HotTakesHeat;
  text: string;
}

export interface HotTakesPlayer {
  id: string;
  name: string;
  score: number;
  defenses: number;
  defensesWon: number;
}

export interface HotTakesBallot {
  playerId: string;
  side: HotTakesSide;
}

export interface HotTakesJudgment {
  playerId: string;
  convinced: boolean;
}

export interface HotTakesConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  heats: HotTakesHeat[];
  rng?: () => number;
  takes?: HotTake[];
}

export interface HotTakesStoredConfig {
  players: { id: string; name: string }[];
  totalRounds: number;
  heats: HotTakesHeat[];
}

export interface HotTakesGameState {
  players: HotTakesPlayer[];
  currentRound: number;
  totalRounds: number;
  phase: HotTakesPhase;
  take: HotTake | null;
  voterIndex: number;
  ballots: HotTakesBallot[];
  split: HotTakesSplit | null;
  minoritySide: HotTakesSide | null;
  defenderIds: string[];
  defenderIndex: number;
  judgeIds: string[];
  judgeIndex: number;
  judgments: HotTakesJudgment[];
  defenseLanded: boolean | null;
  pointsAwarded: string[];
  deck: string[];
  usedTakeIds: string[];
  recycledDeck: boolean;
  catalog: HotTake[];
  config: HotTakesStoredConfig;
  rng: () => number;
}

export interface HotTakesLeaderboardEntry {
  id: string;
  name: string;
  score: number;
  rank: number;
}

export interface HotTakesPublicView {
  phase: HotTakesPhase;
  currentRound: number;
  totalRounds: number;
  take: HotTake | null;
  activePlayer: { id: string; name: string } | null;
  agreeNames: string[] | null;
  disagreeNames: string[] | null;
  split: HotTakesSplit | null;
  minoritySide: HotTakesSide | null;
  defenderNames: string[];
  defenseLanded: boolean | null;
  pointsAwarded: string[];
  leaderboard: HotTakesLeaderboardEntry[];
  winners: HotTakesLeaderboardEntry[];
  anyoneScored: boolean;
}
