import { TENSION_CHALLENGES } from './challenges';
import { TensionChallenge } from './SevenSecondTypes';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 6;
export const TENSION_SECONDS = 7;

export const SEVEN_SECOND_RULES = [
  'Two players get one tiny challenge. Eye contact, a whisper, a straight face.',
  'The phone counts seven seconds. The pair plays it in front of the room.',
  'Everyone else votes pass or fail. A tie is a fail.',
  'Pass gives both players a point. Fail means both take a sip.',
  'No full dare deck. If it breaks, the room already knows.'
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

export function challengesFor(challenges: readonly TensionChallenge[] = TENSION_CHALLENGES): TensionChallenge[] {
  if (challenges.length === 0) {
    throw new Error('No challenges are available');
  }
  const ids = new Set<string>();
  return challenges.map(challenge => {
    const id = challenge.id.trim();
    const text = challenge.text.trim();
    if (id.length === 0 || text.length === 0) {
      throw new Error('Every challenge needs an id and text');
    }
    if (ids.has(id)) {
      throw new Error('Challenge ids must be unique');
    }
    ids.add(id);
    return { id, text };
  });
}
