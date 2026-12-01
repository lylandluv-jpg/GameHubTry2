import { makeCard, standardDeck } from './deck';
import { PlayingCard, RideChoice, RideStage, Suit } from './RideTypes';

export const MIN_PLAYERS = 1;
export const MAX_PLAYERS = 8;
export const MIN_RIDES = 1;
export const MAX_RIDES = 12;
export const DEFAULT_RIDES = 1;

export const STAGE_ORDER: RideStage[] = ['COLOR', 'RANK', 'WINDOW', 'SUIT'];

export const STAGE_LABELS: Record<RideStage, string> = {
  COLOR: 'Red or black',
  RANK: 'Higher or lower',
  WINDOW: 'Inside or outside',
  SUIT: 'Suit'
};

export const RIDE_RULES = [
  'Four cards, one call each. A card stays face down until you call it.',
  'First card: red or black.',
  'Second card: higher or lower than the first. Ace is high. The same rank is a redraw.',
  'Third card: inside or outside the first two. Landing on either edge is a redraw.',
  'Fourth card: name the suit. Finish all four and you rode the bus. A miss ends the ride.'
];

const STAGE_CHOICES: Record<RideStage, RideChoice[]> = {
  COLOR: [
    { id: 'red', label: 'Red' },
    { id: 'black', label: 'Black' }
  ],
  RANK: [
    { id: 'higher', label: 'Higher' },
    { id: 'lower', label: 'Lower' }
  ],
  WINDOW: [
    { id: 'inside', label: 'Inside' },
    { id: 'outside', label: 'Outside' }
  ],
  SUIT: [
    { id: 'hearts', label: 'Hearts' },
    { id: 'diamonds', label: 'Diamonds' },
    { id: 'clubs', label: 'Clubs' },
    { id: 'spades', label: 'Spades' }
  ]
};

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

export function choicesFor(stage: RideStage): RideChoice[] {
  return STAGE_CHOICES[stage];
}

export function nextStage(stage: RideStage): RideStage {
  const index = STAGE_ORDER.indexOf(stage);
  return STAGE_ORDER[Math.min(index + 1, STAGE_ORDER.length - 1)];
}

export function cardsFor(cards: readonly PlayingCard[] | undefined): PlayingCard[] {
  const source = cards ?? standardDeck();
  if (source.length === 0) {
    throw new Error('The deck is empty');
  }
  const ids = new Set<string>();
  return source.map(card => {
    if (!Number.isInteger(card.rank) || card.rank < 2 || card.rank > 14) {
      throw new Error('A card has a rank outside a standard deck');
    }
    if (!['hearts', 'diamonds', 'clubs', 'spades'].includes(card.suit)) {
      throw new Error('A card has an unknown suit');
    }
    const built = makeCard(card.rank, card.suit as Suit);
    if (ids.has(built.id)) {
      throw new Error('The deck has a duplicate card');
    }
    ids.add(built.id);
    return built;
  });
}
