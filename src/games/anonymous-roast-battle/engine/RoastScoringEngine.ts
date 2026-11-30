import {
  AnonymousSubmission,
  LeaderboardEntry,
  RoastScoringRules,
  RoastVote
} from './RoastTypes';

export interface ScoredSubmission {
  submissionId: string;
  authorId: string;
  votes: number;
  points: number;
  isWinner: boolean;
  isSkipped: boolean;
}

interface ScorePlayer {
  id: string;
  name: string;
  score: number;
  winningRoasts: number;
}

export function scoreRound(
  submissions: readonly AnonymousSubmission[],
  votes: readonly RoastVote[],
  rules: RoastScoringRules
): ScoredSubmission[] {
  const valid = submissions.filter(submission => !submission.isSkipped);
  const voteCount = (submissionId: string) => (
    votes.filter(vote => vote.submissionId === submissionId).length
  );
  const unique = [...new Set(valid.map(submission => voteCount(submission.id)))]
    .sort((left, right) => right - left);
  const top = unique[0];
  const second = unique.length > 1 ? unique[1] : undefined;

  return submissions.map(submission => {
    if (submission.isSkipped) {
      return {
        submissionId: submission.id,
        authorId: submission.authorId,
        votes: 0,
        points: 0,
        isWinner: false,
        isSkipped: true
      };
    }

    const votesForSubmission = voteCount(submission.id);
    if (votesForSubmission === top) {
      return {
        submissionId: submission.id,
        authorId: submission.authorId,
        votes: votesForSubmission,
        points: rules.winnerPoints,
        isWinner: true,
        isSkipped: false
      };
    }

    if (second !== undefined && votesForSubmission === second) {
      return {
        submissionId: submission.id,
        authorId: submission.authorId,
        votes: votesForSubmission,
        points: rules.secondPoints,
        isWinner: false,
        isSkipped: false
      };
    }

    return {
      submissionId: submission.id,
      authorId: submission.authorId,
      votes: votesForSubmission,
      points: rules.participationPoints,
      isWinner: false,
      isSkipped: false
    };
  });
}

export function rankLeaderboard(players: readonly ScorePlayer[]): LeaderboardEntry[] {
  const sorted = [...players].sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }
    return left.name.localeCompare(right.name);
  });

  let previousScore: number | null = null;
  let rank = 0;
  return sorted.map((player, index) => {
    if (previousScore !== player.score) {
      rank = index + 1;
      previousScore = player.score;
    }
    return {
      id: player.id,
      name: player.name,
      score: player.score,
      winningRoasts: player.winningRoasts,
      rank
    };
  });
}

export function leaders(board: readonly LeaderboardEntry[]): LeaderboardEntry[] {
  const top = board[0]?.score ?? 0;
  return board.filter(entry => entry.score === top);
}
