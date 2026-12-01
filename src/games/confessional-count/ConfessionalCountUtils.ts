import { CONFESSIONAL_COUNT_QUESTIONS } from './questions';
import { ConfessionalCountQuestion } from './ConfessionalCountTypes';

export const REVEAL_PENALTY_SIPS = 2;
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 8;

export const CONFESSIONAL_COUNT_RULES = [
  'A spicy yes or no appears. Everyone else looks away.',
  'Pass the phone. Each player locks yes or no in private.',
  'The app shows only the count, like 4 of you said yes.',
  'Keep it secret and move on, or someone drinks to reveal names.',
  'Reveals are optional. The tally is the point.'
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

export function questionsFor(
  questions: readonly ConfessionalCountQuestion[] = CONFESSIONAL_COUNT_QUESTIONS
): ConfessionalCountQuestion[] {
  if (questions.length === 0) {
    throw new Error('No questions are available');
  }
  const ids = new Set<string>();
  return questions.map(question => {
    const id = question.id.trim();
    const text = question.text.trim();
    if (id.length === 0 || text.length === 0) {
      throw new Error('Every question needs an id and prompt');
    }
    if (ids.has(id)) {
      throw new Error('Question ids must be unique');
    }
    ids.add(id);
    return { id, text };
  });
}