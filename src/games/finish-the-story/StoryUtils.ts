import { STORY_SEEDS } from './seeds';
import { StoryLine, StorySeed } from './StoryTypes';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const MIN_LAPS = 1;
export const MAX_LAPS = 3;
export const DEFAULT_LAPS = 1;
export const MAX_SENTENCE_LENGTH = 220;

export const STORY_RULES = [
  'The app opens with one sentence. Read it out loud.',
  'Pass the phone. Each player adds exactly one sentence.',
  'The next writer can see the story so far, and nothing else.',
  'Keep going until every player has written once for each lap.',
  'At the end, the full story stays on screen and the app reads it aloud.'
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

export function isSingleSentence(value: string): boolean {
  const withoutEllipsis = value.trim().replace(/\.{3,}/g, '');
  const body = withoutEllipsis.replace(/[.!?]+$/g, '');
  return body.length > 0 && !/[.!?]/.test(body);
}

export function prepareSentence(raw: string): string {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (!text) {
    throw new Error('Write one sentence.');
  }
  if (text.length > MAX_SENTENCE_LENGTH) {
    throw new Error('Keep it to one shorter sentence.');
  }
  if (!isSingleSentence(text)) {
    throw new Error('Add only one sentence.');
  }
  if (/[.!?]$/.test(text) || text.endsWith('...')) {
    return text;
  }
  return `${text}.`;
}

export function storyText(lines: readonly StoryLine[]): string {
  return lines.map(line => line.text).join(' ');
}

export function seedsFor(catalog: readonly StorySeed[] = STORY_SEEDS): StorySeed[] {
  return catalog.filter(seed => seed.id.trim().length > 0 && isSingleSentence(seed.text));
}
