import {
  beginGuessing,
  confirmHandoff,
  createGame,
  nextRound,
  publicView,
  resetGame,
  submitGuess,
  submitStatements
} from '../TwoTruthsEngine';
import { TwoTruthsConfig } from '../TwoTruthsTypes';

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

const players = [
  { id: 'p1', name: 'Ava' },
  { id: 'p2', name: 'Leo' },
  { id: 'p3', name: 'Noor' }
];

function baseConfig(overrides: Partial<TwoTruthsConfig> = {}): TwoTruthsConfig {
  return {
    players,
    totalRounds: 2,
    ...overrides
  };
}

function compose(state = createGame(baseConfig())) {
  return submitStatements(confirmHandoff(state), [
    'I kissed someone at a wedding',
    'I still have an ex saved under a fake name',
    'I have never ghosted anyone'
  ], 2);
}

function guessAll(state: ReturnType<typeof compose>, picks: number[]) {
  let next = beginGuessing(state);
  picks.forEach(pick => {
    if (next.phase === 'GUESS_HANDOFF') {
      next = confirmHandoff(next);
    }
    next = submitGuess(next, pick);
  });
  return next;
}

describe('TwoTruthsEngine', () => {
  it('starts with a storyteller handoff', () => {
    const view = publicView(createGame(baseConfig()));
    expect(view.phase).toBe('STORY_HANDOFF');
    expect(view.storytellerName).toBe('Ava');
    expect(view.statements).toBeNull();
    expect(() => createGame({ players: players.slice(0, 2), totalRounds: 1 })).toThrow();
  });

  it('shows statements to the room after the storyteller locks the lie', () => {
    const view = publicView(compose());
    expect(view.phase).toBe('READ_ALOUD');
    expect(view.statements).toHaveLength(3);
    expect(view.statements?.[2].label).toBe('C');
  });

  it('punishes wrong guessers and the storyteller when the lie is caught', () => {
    const reveal = publicView(guessAll(compose(), [2, 2]));
    expect(reveal.phase).toBe('REVEAL');
    expect(reveal.lieLabel).toBe('C');
    expect(reveal.storytellerDrinks).toBe(true);
    expect(reveal.standings.find(row => row.name === 'Ava')?.drinks).toBe(1);
    expect(reveal.standings.find(row => row.name === 'Leo')?.drinks).toBe(0);
    expect(reveal.standings.find(row => row.name === 'Noor')?.drinks).toBe(0);
  });

  it('only wrong guessers drink when nobody catches the lie', () => {
    const reveal = publicView(guessAll(compose(), [0, 1]));
    expect(reveal.storytellerDrinks).toBe(false);
    expect(reveal.standings.find(row => row.name === 'Ava')?.drinks).toBe(0);
    expect(reveal.standings.find(row => row.name === 'Leo')?.drinks).toBe(1);
    expect(reveal.standings.find(row => row.name === 'Noor')?.drinks).toBe(1);
  });

  it('rotates storyteller and can play again', () => {
    const after = publicView(nextRound(guessAll(compose(), [2, 2])));
    expect(after.phase).toBe('STORY_HANDOFF');
    expect(after.storytellerName).toBe('Leo');
    expect(publicView(resetGame(createGame(baseConfig()))).standings.every(row => row.drinks === 0)).toBe(true);
  });

  it('rejects guesses before statements exist', () => {
    expect(() => submitGuess(createGame(baseConfig()), 0)).toThrow();
    expect(() => submitStatements(confirmHandoff(createGame(baseConfig())), ['', 'b', 'c'], 1)).toThrow();
  });
});