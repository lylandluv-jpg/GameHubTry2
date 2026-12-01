import { RANK_THE_ROOM_PROMPTS } from './prompts';
import { RankTheRoomPrompt } from './RankTheRoomTypes';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 10;
export const DEFAULT_ROUNDS = 6;

export const RANK_THE_ROOM_RULES = [
  'A prompt hits the screen. Best flirt. Worst text-back. Most unhinged ex energy.',
  'Pass the phone. Each player secretly orders everyone else, best fit at the top.',
  'Nobody debates out loud yet. Lock the order one tap at a time.',
  'When everyone is done, the app shows where the room agrees and where it splits.',
  'No scores. Just the judgment map, then the next prompt.'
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

export function promptsFor(prompts: readonly RankTheRoomPrompt[] = RANK_THE_ROOM_PROMPTS): RankTheRoomPrompt[] {
  if (prompts.length === 0) {
    throw new Error('No prompts are available');
  }
  const ids = new Set<string>();
  return prompts.map(prompt => {
    const id = prompt.id.trim();
    const text = prompt.text.trim();
    if (id.length === 0 || text.length === 0) {
      throw new Error('Every prompt needs an id and label');
    }
    if (ids.has(id)) {
      throw new Error('Prompt ids must be unique');
    }
    ids.add(id);
    return { id, text };
  });
}

export function positionLabel(index: number): string {
  return `#${index + 1}`;
}