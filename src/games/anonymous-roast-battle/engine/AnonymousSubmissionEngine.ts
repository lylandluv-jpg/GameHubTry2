import { AnonymousSubmission } from './RoastTypes';

export function normalizeRoast(content: string, characterLimit: number): string {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error('Write a roast before submitting');
  }
  if (trimmed.length > characterLimit) {
    throw new Error(`Keep the roast under ${characterLimit} characters`);
  }
  return trimmed;
}

export function createSubmission(input: AnonymousSubmission): AnonymousSubmission {
  return Object.freeze({
    id: input.id,
    roundId: input.roundId,
    authorId: input.authorId,
    content: input.content,
    submittedAt: input.submittedAt,
    isSkipped: input.isSkipped
  });
}

export function assertUniqueAuthor(
  submissions: readonly AnonymousSubmission[],
  roundId: string,
  authorId: string
): void {
  if (submissions.some(submission => submission.roundId === roundId && submission.authorId === authorId)) {
    throw new Error('You already submitted a roast this round');
  }
}

export function liveSubmissions(submissions: readonly AnonymousSubmission[]): AnonymousSubmission[] {
  return submissions.filter(submission => !submission.isSkipped);
}
