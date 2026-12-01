import { JUST_ONE_WORDS } from './words';
import { JustOneClue, SecretWord } from './JustOneTypes';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 5;

export const JUST_ONE_RULES = [
  'One player is the guesser and looks away. Everyone else sees the secret word.',
  'Pass the phone. Each other player writes exactly one word as a clue.',
  'Clues stay hidden until every clue is in.',
  'Matching clues are wiped, and so is any clue that gives away the secret word.',
  'The guesser sees only the clues that survived, with no names attached.',
  'One correct guess scores a point for the table. The guesser rotates each round.'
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

export function normalizeWord(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function isOneWord(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return false;
  }
  return normalizeWord(trimmed).length > 0;
}

export function isTooClose(clue: string, secret: string): boolean {
  const left = normalizeWord(clue);
  const right = normalizeWord(secret);
  if (!left || !right) {
    return false;
  }
  if (left === right || left.includes(right)) {
    return true;
  }
  return right.includes(left) && left.length >= 4;
}

export function settleClues(clues: readonly JustOneClue[], secret: string): JustOneClue[] {
  const counts = new Map<string, number>();
  clues.forEach(clue => {
    counts.set(clue.normalized, (counts.get(clue.normalized) ?? 0) + 1);
  });
  return clues.map(clue => {
    if (isTooClose(clue.text, secret)) {
      return { ...clue, outcome: 'too_close' };
    }
    if ((counts.get(clue.normalized) ?? 0) > 1) {
      return { ...clue, outcome: 'duplicate' };
    }
    return { ...clue, outcome: 'kept' };
  });
}

export function wordsFor(catalog: readonly SecretWord[] = JUST_ONE_WORDS): SecretWord[] {
  return catalog.filter(word => word.id.trim().length > 0 && isOneWord(word.text));
}
