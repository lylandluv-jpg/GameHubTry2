export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 5;

export const TWO_TRUTHS_RULES = [
  'One player is the storyteller. They lock in two truths and one lie about dating, crushes, or awkward nights.',
  'The room hears all three statements. No clues yet.',
  'Pass the phone. Everyone else privately picks the lie.',
  'Wrong guesses drink. If anyone catches the lie, the storyteller drinks too.',
  'The storyteller rotates each round.'
];

export const STATEMENT_LABELS = ['A', 'B', 'C'] as const;

export const COMPOSE_HINTS = [
  'Something spicy but true',
  'Your second truth',
  'The lie they will believe'
];