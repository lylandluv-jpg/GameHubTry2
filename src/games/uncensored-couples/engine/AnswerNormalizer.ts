/**
 * Light normalization for free-text answers.
 * Trims, lowercases, strips punctuation, and collapses whitespace.
 * It does not fuzzy-match different phrases.
 */
export function normalizeAnswer(value: string): string {
  return value
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function answersMatchText(left: string, right: string): boolean {
  const normalizedLeft = normalizeAnswer(left);
  const normalizedRight = normalizeAnswer(right);
  return normalizedLeft.length > 0 && normalizedLeft === normalizedRight;
}
