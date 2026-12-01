import { SECRETS } from './secrets';
import { Secret, SecretCategory, TimerOption } from './TwentyQuestionsTypes';

export const CATEGORIES: SecretCategory[] = ['PEOPLE', 'PLACES', 'THINGS'];
export const TIMER_OPTIONS: TimerOption[] = [60, 90, 120];
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 4;
export const DEFAULT_TIMER: TimerOption = 90;
export const QUESTION_LIMIT = 20;
export const DEAL_SIZE = 3;
export const KEEPER_POINTS = 2;
export const GUESSER_POINTS = 1;

export const TWENTY_QUESTIONS_RULES = [
  'One player is the keeper and picks a secret from three cards.',
  'Everyone else asks yes-or-no questions out loud.',
  'The keeper taps Yes or No. Each answer uses one of the 20.',
  'One shared timer runs for the whole round and pauses only for a guess.',
  'The room can guess early. A wrong guess uses one question.',
  'When time runs out, or 20 questions are used, there is one last guess.',
  'Guessers score if they name it. The keeper scores if the room is stumped.'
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

export function secretsFor(categories: readonly SecretCategory[], catalog: readonly Secret[] = SECRETS): Secret[] {
  const selected = new Set(categories);
  return catalog.filter(item => selected.has(item.category));
}

export function isTimerOption(value: number): value is TimerOption {
  return TIMER_OPTIONS.includes(value as TimerOption);
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${minutes}:${rest.toString().padStart(2, '0')}`;
}

export function categoryLabel(category: SecretCategory): string {
  if (category === 'PEOPLE') return 'Person';
  if (category === 'PLACES') return 'Place';
  return 'Thing';
}
