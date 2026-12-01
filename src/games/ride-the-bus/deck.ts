import { CardColor, PlayingCard, Suit } from './RideTypes';

export const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

const SUIT_SYMBOL: Record<Suit, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠'
};

const FACE: Record<number, string> = {
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A'
};

export function cardColor(suit: Suit): CardColor {
  return suit === 'hearts' || suit === 'diamonds' ? 'red' : 'black';
}

export function rankLabel(rank: number): string {
  return FACE[rank] ?? String(rank);
}

export function makeCard(rank: number, suit: Suit): PlayingCard {
  return {
    id: `${rank}-${suit}`,
    rank,
    suit,
    label: `${rankLabel(rank)}${SUIT_SYMBOL[suit]}`,
    color: cardColor(suit)
  };
}

export function standardDeck(): PlayingCard[] {
  return SUITS.flatMap(suit => RANKS.map(rank => makeCard(rank, suit)));
}
