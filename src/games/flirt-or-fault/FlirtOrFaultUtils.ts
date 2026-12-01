import { FLIRT_OR_FAULT_LINES } from './lines';
import { FlirtOrFaultLine } from './FlirtOrFaultTypes';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 8;

export const FLIRT_OR_FAULT_RULES = [
  'A bold or cringe line appears. One player is up.',
  'Deliver it to someone you pick, or take the sip on the card.',
  'No forced kiss. No spin. Just performance or penalty.',
  'The performer rotates each round.',
  'Clips welcome. Opting out is always on the table.'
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

export function linesFor(lines: readonly FlirtOrFaultLine[] = FLIRT_OR_FAULT_LINES): FlirtOrFaultLine[] {
  if (lines.length === 0) {
    throw new Error('No lines are available');
  }
  const ids = new Set<string>();
  return lines.map(line => {
    const id = line.id.trim();
    const text = line.text.trim();
    if (id.length === 0 || text.length === 0) {
      throw new Error('Every line needs an id and text');
    }
    if (line.sips !== 1 && line.sips !== 2) {
      throw new Error('Opt-out penalty is one sip or two');
    }
    if (ids.has(id)) {
      throw new Error('Line ids must be unique');
    }
    ids.add(id);
    return { id, text, sips: line.sips };
  });
}