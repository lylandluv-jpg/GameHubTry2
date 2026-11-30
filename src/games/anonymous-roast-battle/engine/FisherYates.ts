export type Rng = () => number;

export function randomIndex(length: number, rng: Rng): number {
  if (length <= 0) {
    throw new Error('Nothing to choose');
  }

  const roll = rng();
  if (!Number.isFinite(roll)) {
    throw new Error('Random source returned an unusable value');
  }

  const index = Math.floor(roll * length);
  if (index < 0) {
    return 0;
  }
  if (index >= length) {
    return length - 1;
  }
  return index;
}

export function fisherYatesShuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const roll = rng();
    if (!Number.isFinite(roll)) {
      throw new Error('Random source returned an unusable value');
    }

    let j = Math.floor(roll * (i + 1));
    if (j < 0) {
      j = 0;
    }
    if (j > i) {
      j = i;
    }

    const current = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = current;
  }

  return shuffled;
}
