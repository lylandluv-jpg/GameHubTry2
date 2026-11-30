import { RAPID_FIRE_PROMPTS } from './prompts';
import {
  RapidFireDifficulty,
  RapidFirePrompt,
  RapidFireTimerOption
} from './RapidFireTypes';

export const DIFFICULTIES: RapidFireDifficulty[] = ['FUN', 'SPICY', 'EXTREME'];
export const TIMER_OPTIONS: RapidFireTimerOption[] = [5, 7, 10];
export const MIN_PLAYERS = 2;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 50;
export const DEFAULT_ROUNDS = 10;
export const DEFAULT_TIMER: RapidFireTimerOption = 5;
export const ANSWERS_REQUIRED = 3;
export const SUDDEN_DEATH_FAILS = 3;
export const DOUBLE_POINT_CHANCE = 0.22;

export const RAPID_FIRE_RULES = [
  'Players take turns on one phone.',
  'A random prompt appears for the active player.',
  'They get a few seconds to name three things out loud.',
  'Everyone else judges whether the answers count.',
  'A valid finish earns the points on the card. A miss earns zero.',
  'Pass the phone and keep going until the rounds run out.',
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

export function promptsFor(difficulties: readonly RapidFireDifficulty[]): RapidFirePrompt[] {
  const selected = new Set(difficulties);
  return RAPID_FIRE_PROMPTS.filter(prompt => selected.has(prompt.difficulty));
}

export function displaySeconds(remaining: number): number {
  if (remaining <= 0) {
    return 0;
  }
  return Math.ceil(remaining - 1e-6);
}

export function timerBand(remaining: number): 'green' | 'yellow' | 'red' {
  if (remaining <= 1) {
    return 'red';
  }
  if (remaining <= 3) {
    return 'yellow';
  }
  return 'green';
}

export function isTimerOption(value: number): value is RapidFireTimerOption {
  return value === 5 || value === 7 || value === 10;
}
