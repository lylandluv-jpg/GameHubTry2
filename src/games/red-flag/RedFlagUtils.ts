import { DATE_IDEAS } from './dates';
import { DateIdea } from './RedFlagTypes';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 8;
export const DEFAULT_ROUNDS = 5;
export const CHARACTER_LIMIT = 70;

export const RED_FLAG_RULES = [
  'Two date ideas appear for the whole room.',
  'Pass the phone. Each player secretly writes one dealbreaker.',
  'They attach that dealbreaker to one of the two dates.',
  'Dealbreakers are shown with no names.',
  'Everyone picks the date they would still take.',
  'Players whose dealbreaker is on the chosen date score.',
  'A tie means the room could not choose, and nobody scores.'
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

export function cleanFlag(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function dateCatalog(catalog: readonly DateIdea[] = DATE_IDEAS): DateIdea[] {
  return [...catalog];
}
