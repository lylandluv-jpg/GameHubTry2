import { CAPTION_SCENES } from './scenes';
import { CaptionScene, CaptionSource } from './CaptionThisTypes';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 8;
export const DEFAULT_ROUNDS = 5;
export const CHARACTER_LIMIT = 80;
export const PHOTO_NOTE_LIMIT = 60;

export const CAPTION_RULES = [
  'A scene appears: a big emoji picture, or a real photo the room holds up.',
  'Pass the phone. Each player writes one caption in private.',
  'Captions are shuffled and read with no names attached.',
  'Each player votes for the best caption and cannot vote for their own.',
  'Authors are revealed only after every vote is locked. Every vote is a point.',
  'The highest score after the last scene wins. Tied scores share the win.'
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

export function cleanCaption(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function scenesFor(catalog: readonly CaptionScene[] = CAPTION_SCENES): CaptionScene[] {
  return catalog.map(scene => ({ ...scene, source: 'emoji' as CaptionSource }));
}

export function blankPhoto(round: number): CaptionScene {
  return {
    id: `photo-${round}`,
    emojis: '📷',
    setting: '',
    source: 'photo'
  };
}
