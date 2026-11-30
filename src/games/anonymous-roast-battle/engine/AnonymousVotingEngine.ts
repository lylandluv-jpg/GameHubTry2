import { fisherYatesShuffle, Rng } from './FisherYates';
import {
  AnonymousRevealEntry,
  AnonymousSubmission,
  RoastVote
} from './RoastTypes';

export interface RevealLink {
  anonymousId: string;
  submissionId: string;
  content: string;
  displayOrder: number;
}

export function toPublicEntry(link: RevealLink): AnonymousRevealEntry {
  return {
    anonymousId: link.anonymousId,
    content: link.content,
    displayOrder: link.displayOrder
  };
}

export function buildRevealLinks(
  submissions: readonly AnonymousSubmission[],
  roundNumber: number,
  rng: Rng
): RevealLink[] {
  const live = submissions.filter(submission => !submission.isSkipped);
  const shuffled = fisherYatesShuffle(live, rng);
  const ids = new Set(shuffled.map(submission => submission.id));
  if (ids.size !== shuffled.length) {
    throw new Error('Shuffle produced duplicate entries');
  }

  return shuffled.map((submission, index) => Object.freeze({
    anonymousId: `anon-${roundNumber}-${index + 1}`,
    submissionId: submission.id,
    content: submission.content,
    displayOrder: index + 1
  }));
}

export function ballotForVoter(
  links: readonly RevealLink[],
  submissions: readonly AnonymousSubmission[],
  voterId: string
): AnonymousRevealEntry[] {
  const ownIds = new Set(
    submissions.filter(submission => submission.authorId === voterId).map(submission => submission.id)
  );

  return links
    .filter(link => !ownIds.has(link.submissionId))
    .map(toPublicEntry);
}

export function createVote(
  voterId: string,
  anonymousId: string,
  links: readonly RevealLink[],
  submissions: readonly AnonymousSubmission[],
  votes: readonly RoastVote[],
  roundId: string
): RoastVote {
  if (votes.some(vote => vote.voterId === voterId && vote.roundId === roundId)) {
    throw new Error('You already voted this round');
  }

  const link = links.find(item => item.anonymousId === anonymousId);
  if (!link) {
    throw new Error('That roast cannot be voted on');
  }

  const submission = submissions.find(item => item.id === link.submissionId);
  if (!submission || submission.isSkipped) {
    throw new Error('That roast cannot be voted on');
  }

  if (submission.authorId === voterId) {
    throw new Error('You cannot vote for your own roast');
  }

  return Object.freeze({
    voterId,
    submissionId: submission.id,
    roundId
  });
}
