import { makeCard, standardDeck } from '../deck';
import {
  confirmHandoff,
  createGame,
  drawAgain,
  guess,
  nextRide,
  publicView,
  resetGame
} from '../RideEngine';
import { PlayingCard, RideConfig, RideGameState } from '../RideTypes';

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
interface JestMatchers {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toThrow(expected?: unknown): void;
  toBeGreaterThan(expected: number): void;
  toBeNull(): void;
  toContain(expected: unknown): void;
  toHaveLength(expected: number): void;
}
declare function expect(value: unknown): JestMatchers;

const solo = [{ id: 'p1', name: 'Ava' }];
const pair = [...solo, { id: 'p2', name: 'Leo' }];

function deckOf(...cards: PlayingCard[]): PlayingCard[] {
  return cards;
}

function baseConfig(overrides: Partial<RideConfig> = {}): RideConfig {
  return {
    players: solo,
    totalRides: 1,
    deck: deckOf(makeCard(7, 'hearts'), makeCard(13, 'spades'), makeCard(10, 'clubs'), makeCard(4, 'diamonds')),
    ...overrides
  };
}

function calls(state: RideGameState, choices: string[]): RideGameState {
  return choices.reduce((current, choice) => {
    let next = current.phase === 'HANDOFF' ? confirmHandoff(current) : current;
    next = guess(next, choice);
    while (next.phase === 'PUSH') {
      next = drawAgain(next);
    }
    return next;
  }, state);
}

describe('Ride the Bus deck', () => {
  it('ships a 52-card deck with ace high', () => {
    const deck = standardDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map(card => card.id)).size).toBe(52);
    expect(deck.filter(card => card.color === 'red')).toHaveLength(26);
    expect(makeCard(14, 'spades').label).toBe('A♠');
    expect(makeCard(10, 'hearts').label).toBe('10♥');
  });
});

describe('RideEngine', () => {
  it('lets one player ride and rejects a broken setup', () => {
    const hidden = publicView(createGame(baseConfig()));
    expect(hidden.phase).toBe('GUESS');
    expect(hidden.riderName).toBe('Ava');
    expect(hidden.cards).toEqual([]);
    expect(hidden.prompt).toBe('What color is the first card?');
    expect(hidden.choices?.map(choice => choice.id)).toEqual(['red', 'black']);
    expect(publicView(createGame(baseConfig({ players: pair }))).phase).toBe('HANDOFF');
    expect(() => createGame(baseConfig({ players: [] }))).toThrow();
    expect(() => createGame(baseConfig({ totalRides: 0 }))).toThrow();
    expect(() => createGame(baseConfig({
      deck: [makeCard(7, 'hearts'), makeCard(7, 'hearts')]
    }))).toThrow();
  });

  it('ends the ride on a wrong color before any later card', () => {
    const missed = publicView(guess(createGame(baseConfig()), 'black'));
    expect(missed.phase).toBe('RIDE_RESULT');
    expect(missed.completed).toBe(false);
    expect(missed.fellAt).toBe('Red or black');
    expect(missed.cards).toEqual([{ label: '7♥', color: 'red' }]);
    expect(missed.standings).toEqual([{ name: 'Ava', rides: 0 }]);
    expect(() => guess(guess(createGame(baseConfig()), 'black'), 'red')).toThrow();
  });

  it('redraws a tied rank and a card that lands on the edge', () => {
    const tied = createGame(baseConfig({
      deck: deckOf(
        makeCard(7, 'hearts'),
        makeCard(7, 'clubs'),
        makeCard(9, 'spades'),
        makeCard(9, 'diamonds'),
        makeCard(8, 'clubs')
      )
    }));
    const pushed = guess(guess(tied, 'red'), 'higher');
    const waiting = publicView(pushed);
    expect(waiting.phase).toBe('PUSH');
    expect(waiting.cards).toEqual([{ label: '7♥', color: 'red' }]);
    expect(waiting.lastCard).toEqual({ label: '7♣', color: 'black' });
    expect(waiting.choices).toBeNull();

    const afterTie = publicView(drawAgain(pushed));
    expect(afterTie.phase).toBe('GUESS');
    expect(afterTie.stageLabel).toBe('Inside or outside');
    expect(afterTie.prompt).toBe('Inside or outside 7♥ and 9♠?');

    const edge = guess(drawAgain(pushed), 'inside');
    expect(publicView(edge).phase).toBe('PUSH');
    expect(publicView(edge).lastCard).toEqual({ label: '9♦', color: 'red' });
    const inside = publicView(drawAgain(edge));
    expect(inside.phase).toBe('GUESS');
    expect(inside.stageLabel).toBe('Suit');
    expect(inside.cards.map(card => card.label)).toEqual(['7♥', '9♠', '8♣']);
  });

  it('scores a clean ride and treats ace as high', () => {
    const clear = publicView(calls(createGame(baseConfig()), ['red', 'higher', 'inside', 'diamonds']));
    expect(clear.phase).toBe('RIDE_RESULT');
    expect(clear.completed).toBe(true);
    expect(clear.cards.map(card => card.label)).toEqual(['7♥', 'K♠', '10♣', '4♦']);
    expect(clear.standings).toEqual([{ name: 'Ava', rides: 1 }]);

    const ace = publicView(calls(createGame(baseConfig({
      deck: deckOf(makeCard(13, 'spades'), makeCard(14, 'hearts'), makeCard(2, 'clubs'), makeCard(3, 'diamonds')),
      totalRides: 1
    })), ['black', 'higher', 'outside', 'diamonds']));
    expect(ace.completed).toBe(true);

    const aceLow = publicView(guess(guess(createGame(baseConfig({
      deck: deckOf(makeCard(14, 'spades'), makeCard(2, 'hearts'))
    })), 'black'), 'higher'));
    expect(aceLow.completed).toBe(false);
    expect(aceLow.fellAt).toBe('Higher or lower');
  });

  it('passes the phone and crowns the table', () => {
    let state = nextRide(calls(createGame(baseConfig({ players: pair, totalRides: 2 })), ['red', 'higher', 'inside', 'diamonds']));
    const second = publicView(state);
    expect(second.phase).toBe('HANDOFF');
    expect(second.rideNumber).toBe(2);
    expect(second.riderName).toBe('Leo');
    expect(second.cards).toEqual([]);

    state = nextRide(calls(state, ['black']));
    const done = publicView(state);
    expect(done.phase).toBe('GAME_OVER');
    expect(done.standings).toEqual([
      { name: 'Ava', rides: 1 },
      { name: 'Leo', rides: 0 }
    ]);
    expect(done.log).toHaveLength(2);

    const again = publicView(resetGame(state));
    expect(again.rideNumber).toBe(1);
    expect(again.standings.every(standing => standing.rides === 0)).toBe(true);
  });
});
