import { HOT_TAKES } from './takes';
import { HotTake, HotTakesHeat } from './HotTakesTypes';

export const HEATS: HotTakesHeat[] = ['MILD', 'SPICY', 'UNCENSORED'];
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 5;

export const HOT_TAKES_RULES = [
  'A spicy opinion appears. Read it out loud.',
  'Pass the phone. Each player secretly picks agree or disagree.',
  'Votes stay hidden until everyone has locked a side.',
  'The smaller side is the minority, and they have to defend it.',
  'A tie or a unanimous room means nobody defends.',
  'The majority then votes, in private, on whether the defense landed.',
  'If most of the majority is convinced, every minority player scores.',
  'Highest score wins. Tied scores share the crown.'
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

export function takesFor(heats: readonly HotTakesHeat[], catalog: readonly HotTake[] = HOT_TAKES): HotTake[] {
  const selected = new Set(heats);
  return catalog.filter(item => selected.has(item.heat));
}
