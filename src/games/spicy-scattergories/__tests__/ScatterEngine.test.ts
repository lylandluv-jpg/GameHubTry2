import {
  advance,
  beginAnswers,
  confirmPass,
  createGame,
  lockAnswer,
  publicView
} from '../ScatterEngine';
import { ScatterConfig, ScatterGameState } from '../ScatterTypes';

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
interface JestMatchers {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toThrow(expected?: unknown): void;
}
declare function expect(value: unknown): JestMatchers;

const players = [
  { id: 'p1', name: 'Ava' },
  { id: 'p2', name: 'Leo' },
  { id: 'p3', name: 'Mina' }
];

function config(letter = 'K'): ScatterConfig {
  return {
    players,
    totalRounds: 1,
    letters: [letter],
    categories: [{ id: 'body', text: 'Body part' }],
    rng: () => 0
  };
}

function answer(state: ScatterGameState, raws: string[]): ScatterGameState {
  let current = confirmPass(beginAnswers(state));
  raws.forEach((raw, index) => {
    current = lockAnswer(current, raw);
    if (index < raws.length - 1) {
      current = confirmPass(current);
    }
  });
  return current;
}

describe('ScatterEngine', () => {
  it('scores a unique answer and drinks on duplicates', () => {
    const view = publicView(answer(createGame(config()), ['Kiss', 'kiss!', 'Knuckle']));
    expect(view.rows.map(row => row.outcome)).toEqual(['duplicate', 'duplicate', 'unique']);
    expect(view.seats.find(seat => seat.name === 'Mina')?.points).toBe(1);
    expect(view.seats.find(seat => seat.name === 'Ava')?.drinks).toBe(1);
    expect(view.seats.find(seat => seat.name === 'Leo')?.points).toBe(0);
  });

  it('drinks when the answer misses the letter or is blank', () => {
    const view = publicView(answer(createGame(config('B')), ['back seat', 'Backseat', '']));
    expect(view.rows.map(row => row.outcome)).toEqual(['duplicate', 'duplicate', 'invalid']);
    expect(view.seats.every(seat => seat.drinks === 1)).toBe(true);
    expect(view.seats.every(seat => seat.points === 0)).toBe(true);
  });

  it('shows the letter and category before answers open', () => {
    const view = publicView(createGame(config()));
    expect(view.phase).toBe('CARD');
    expect(view.letter).toBe('K');
    expect(view.category).toBe('Body part');
    expect(view.seconds).toBe(20);
    expect(() => lockAnswer(createGame(config()), 'Knee')).toThrow();
    expect(publicView(advance(answer(createGame(config()), ['Knee', 'Knuckle', 'Knee']))).phase).toBe('GAME_OVER');
  });
});
