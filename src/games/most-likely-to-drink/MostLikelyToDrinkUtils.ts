import { MOST_LIKELY_TO_DRINK_PROMPTS } from './prompts';
import { MostLikelyToDrinkPrompt } from './MostLikelyToDrinkTypes';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 8;

export const MOST_LIKELY_TO_DRINK_RULES = [
  'A situation appears. Most likely to start a toast. Most likely to lose the group.',
  'Count to three and point. Everyone points at one player.',
  'Tap the player the room landed on.',
  'That player takes the penalty on the card: a sip, or two. Anyone can pass.',
  'There is no score. The next situation is a new point.'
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

export function penaltyLabel(sips: number): string {
  return sips === 1 ? 'a sip' : `${sips} sips`;
}

export function promptsFor(
  prompts: readonly MostLikelyToDrinkPrompt[] = MOST_LIKELY_TO_DRINK_PROMPTS
): MostLikelyToDrinkPrompt[] {
  if (prompts.length === 0) {
    throw new Error('No prompts are available');
  }
  const ids = new Set<string>();
  return prompts.map(prompt => {
    const id = prompt.id.trim();
    const text = prompt.text.trim();
    if (id.length === 0 || text.length === 0) {
      throw new Error('Every prompt needs an id and a situation');
    }
    if (prompt.sips !== 1 && prompt.sips !== 2) {
      throw new Error('A penalty is one sip or two sips');
    }
    if (ids.has(id)) {
      throw new Error('Prompt ids must be unique');
    }
    ids.add(id);
    return { id, text, sips: prompt.sips };
  });
}
