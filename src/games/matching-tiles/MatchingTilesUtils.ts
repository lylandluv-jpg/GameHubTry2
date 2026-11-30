import { CHALLENGES } from './challenges';
import {
  Challenge,
  ChallengeDifficulty,
  Tile
} from './MatchingTilesTypes';

export const MIN_PAIR_COUNT = 4;
export const MAX_PAIR_COUNT = 12;
export const DEFAULT_PAIR_COUNT = 8;
export const MISMATCH_DELAY_MS = 900;

export const PAIR_SYMBOLS = [
  '💋', '🌹', '🔥', '🍷', '💎', '🌙',
  '🍓', '💫', '🖤', '👑', '🍒', '✨'
];

export const DIFFICULTIES: ChallengeDifficulty[] = ['FLIRTY', 'SPICY', 'EXTREME'];

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = next[i];
    next[i] = next[j];
    next[j] = current;
  }
  return next;
}

export function createTiles(pairCount: number, rng: () => number): Tile[] {
  const tiles: Tile[] = [];
  for (let index = 0; index < pairCount; index += 1) {
    const pairId = `pair-${index}`;
    const symbol = PAIR_SYMBOLS[index];
    tiles.push(
      { id: `${pairId}-a`, pairId, symbol, matched: false },
      { id: `${pairId}-b`, pairId, symbol, matched: false }
    );
  }
  return shuffle(tiles, rng);
}

export function pickChallenge(
  difficulties: readonly ChallengeDifficulty[],
  usedChallengeIds: readonly string[],
  rng: () => number
): Challenge {
  const pool = CHALLENGES.filter(challenge => difficulties.includes(challenge.difficulty));
  const source = pool.length > 0 ? pool : CHALLENGES;
  const fresh = source.filter(challenge => !usedChallengeIds.includes(challenge.id));
  const pickFrom = fresh.length > 0 ? fresh : source;
  const index = Math.floor(rng() * pickFrom.length) % pickFrom.length;
  return pickFrom[index];
}

export function defaultRng(): number {
  return Math.random();
}
