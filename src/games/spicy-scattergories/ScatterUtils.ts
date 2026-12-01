import { SCATTER_CATEGORIES, SCATTER_LETTERS } from './categories';
import { ScatterCategory } from './ScatterTypes';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 6;
export const SCATTER_SECONDS = 20;

export const SCATTER_RULES = [
  'A letter and a category hit the screen. You get twenty seconds.',
  'Pass the phone and type one answer that starts with that letter.',
  'Unique answers score a point.',
  'Matching answers drink. So do blanks and answers on the wrong letter.',
  'Faster than a long list game, and the categories stay messy.'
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

export function categoriesFor(categories: readonly ScatterCategory[] = SCATTER_CATEGORIES): ScatterCategory[] {
  if (categories.length === 0) {
    throw new Error('No categories are available');
  }
  const ids = new Set<string>();
  return categories.map(category => {
    const id = category.id.trim();
    const text = category.text.trim();
    if (id.length === 0 || text.length === 0) {
      throw new Error('Every category needs an id and text');
    }
    if (ids.has(id)) {
      throw new Error('Category ids must be unique');
    }
    ids.add(id);
    return { id, text };
  });
}

export function lettersFor(letters: readonly string[] = SCATTER_LETTERS): string[] {
  const cleaned = letters.map(letter => letter.trim().toUpperCase());
  if (cleaned.length === 0 || cleaned.some(letter => !/^[A-Z]$/.test(letter))) {
    throw new Error('Letters must be single A to Z characters');
  }
  if (new Set(cleaned).size !== cleaned.length) {
    throw new Error('Letters must be unique');
  }
  return cleaned;
}

export function normalizeAnswer(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}
