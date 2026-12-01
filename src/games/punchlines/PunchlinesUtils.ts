import { PUNCHLINE_PROMPTS } from './prompts';
import { PunchlinePrompt } from './PunchlinesTypes';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 8;
export const DEFAULT_ROUNDS = 5;
export const CHARACTER_LIMIT = 80;

export const PUNCHLINES_RULES = [
  'The same prompt appears for everyone.',
  'Pass the phone. Each player writes one funny answer in private.',
  'Answers are shuffled and read with no names attached.',
  'Each player votes for a favorite, and cannot vote for their own.',
  'Votes stay hidden until everyone has locked one in.',
  'Authors are revealed only after the vote. Every vote is a point.',
  'The highest score wins. Tied scores share the crown.'
];

export function defaultRng(): number {
  return Math.random();
}

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swapIndex];
    copy[swapIndex] = current;
  }
  return copy;
}

export function promptsFor(catalog: readonly PunchlinePrompt[] = PUNCHLINE_PROMPTS): PunchlinePrompt[] {
  return [...catalog];
}

export function cleanAnswer(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}
