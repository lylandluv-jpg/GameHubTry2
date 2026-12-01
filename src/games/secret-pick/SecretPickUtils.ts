import { SECRET_PROMPTS } from './prompts';
import { SecretPrompt } from './SecretPickTypes';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 6;

export const SECRET_PICK_RULES = [
  'A prompt appears, like who you would disappear with for an hour.',
  'Pass the phone. Each player secretly taps one other name.',
  'Mutual picks get a spotlight and a point each.',
  'Everyone else stays hidden.',
  'A player can take a sip to peek at one hidden pick. Then move on.'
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

export function promptsFor(prompts: readonly SecretPrompt[] = SECRET_PROMPTS): SecretPrompt[] {
  if (prompts.length === 0) {
    throw new Error('No prompts are available');
  }
  const ids = new Set<string>();
  return prompts.map(prompt => {
    const id = prompt.id.trim();
    const text = prompt.text.trim();
    if (id.length === 0 || text.length === 0) {
      throw new Error('Every prompt needs an id and text');
    }
    if (ids.has(id)) {
      throw new Error('Prompt ids must be unique');
    }
    ids.add(id);
    return { id, text };
  });
}
