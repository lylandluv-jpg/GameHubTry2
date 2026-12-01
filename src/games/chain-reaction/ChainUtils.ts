import { CHAIN_WORDS } from './words';
import { ChainWord } from './ChainTypes';

export const TURN_LIMIT_MS = 3000;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 6;
export const MAX_WORD_LENGTH = 24;
export const MAX_WORD_PARTS = 2;

export const CHAIN_RULES = [
  'A starter word hits the screen. Ocean, thunder, school.',
  'Players go in order. The named player has three seconds to say a word that connects.',
  'Lock it in before the clock hits zero. The phone stays in the middle of the room.',
  'A word already in the chain is a repeat. Letting the clock run out is a stall.',
  'The first repeat or stall loses the round. Everyone else scores a point.',
  'The highest score after the last starter word wins.'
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

export function wordKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9'\-\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function displayWord(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function wordsFor(words: readonly ChainWord[] = CHAIN_WORDS): ChainWord[] {
  if (words.length === 0) {
    throw new Error('No starter words are available');
  }
  const ids = new Set<string>();
  return words.map(word => {
    const id = word.id.trim();
    const text = word.text.trim();
    const key = wordKey(text);
    if (id.length === 0 || key.length === 0) {
      throw new Error('Every starter word needs an id and a word');
    }
    if (key.split(' ').length > MAX_WORD_PARTS || key.length > MAX_WORD_LENGTH) {
      throw new Error('Starter words have to stay short');
    }
    if (ids.has(id)) {
      throw new Error('Starter word ids must be unique');
    }
    ids.add(id);
    return { id, text };
  });
}
