import { FIRST_TO_FIVE_TOPICS } from './topics';
import { FirstToFiveTopic } from './FirstToFiveTypes';

export const TARGET_COUNT = 5;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 6;

export const FIRST_TO_FIVE_RULES = [
  'A topic appears for the whole room. Songs from the 90s, pizza toppings, and so on.',
  'Say the answers out loud. The first player to name five taps their name.',
  'The room checks the list. Five real answers score one point.',
  'A miss locks that player out of the round so someone else can finish.',
  'The highest score after the last topic wins.'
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

export function topicsFor(topics: readonly FirstToFiveTopic[] = FIRST_TO_FIVE_TOPICS): FirstToFiveTopic[] {
  if (topics.length === 0) {
    throw new Error('No topics are available');
  }
  const ids = new Set<string>();
  topics.forEach(topic => {
    const id = topic.id.trim();
    const text = topic.text.trim();
    if (id.length === 0 || text.length === 0) {
      throw new Error('Every topic needs an id and a prompt');
    }
    if (ids.has(id)) {
      throw new Error('Topic ids must be unique');
    }
    ids.add(id);
  });
  return topics.map(topic => ({ id: topic.id.trim(), text: topic.text.trim() }));
}
