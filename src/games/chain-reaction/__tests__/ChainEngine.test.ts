import {
  advance,
  createGame,
  publicView,
  resetGame,
  stall,
  submitWord
} from '../ChainEngine';
import { ChainConfig, ChainWord } from '../ChainTypes';
import { CHAIN_WORDS } from '../words';
import { TURN_LIMIT_MS } from '../ChainUtils';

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

const words: ChainWord[] = [
  { id: 'ocean', text: 'Ocean' },
  { id: 'fire', text: 'Fire' },
  { id: 'school', text: 'School' }
];

function baseConfig(overrides: Partial<ChainConfig> = {}): ChainConfig {
  return {
    players,
    totalRounds: 2,
    words,
    rng: () => 0.99,
    ...overrides
  };
}

describe('Chain Reaction words', () => {
  it('ships a deck of short starter words and a three-second turn', () => {
    expect(TURN_LIMIT_MS).toBe(3000);
    expect(CHAIN_WORDS.length).toBeGreaterThan(30);
    expect(new Set(CHAIN_WORDS.map(word => word.id)).size).toBe(CHAIN_WORDS.length);
    expect(CHAIN_WORDS.map(word => word.text)).toContain('Ocean');
    expect(CHAIN_WORDS.map(word => word.text)).toContain('Thunder');
  });
});

describe('ChainEngine', () => {
  it('opens on a starter word for the first player and rejects a broken setup', () => {
    const view = publicView(createGame(baseConfig()));
    expect(view.phase).toBe('TURN');
    expect(view.limitMs).toBe(3000);
    expect(view.starter).toBe('Ocean');
    expect(view.lastWord).toBe('Ocean');
    expect(view.activePlayerName).toBe('Ava');
    expect(view.chain).toHaveLength(1);
    expect(() => createGame(baseConfig({ players: players.slice(0, 1) }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 0 }))).toThrow();
    expect(() => createGame(baseConfig({
      players: [...players, { id: 'p1', name: 'Kai' }]
    }))).toThrow();
    expect(() => createGame(baseConfig({ words: [] }))).toThrow();
  });

  it('keeps a fresh word in the chain and hands the turn onward', () => {
    const started = createGame(baseConfig());
    const next = publicView(submitWord(started, 'p1', '  Wave! '));
    expect(next.phase).toBe('TURN');
    expect(next.activePlayerName).toBe('Leo');
    expect(next.chain.map(link => link.word)).toEqual(['Ocean', 'Wave!']);
    expect(next.chain[1].playerName).toBe('Ava');
    expect(next.lastWord).toBe('Wave!');
    expect(next.standings.every(row => row.score === 0)).toBe(true);
  });

  it('ends the round when a word repeats, including the starter', () => {
    let state = createGame(baseConfig());
    state = submitWord(state, 'p1', 'wave');
    state = submitWord(state, 'p2', 'surf');
    const repeated = publicView(submitWord(state, 'p3', 'OCEAN'));
    expect(repeated.phase).toBe('ROUND_RESULT');
    expect(repeated.outcome).toBe('repeat');
    expect(repeated.loserName).toBe('Noor');
    expect(repeated.failedWord).toBe('OCEAN');
    expect(repeated.chain.map(link => link.word)).toEqual(['Ocean', 'wave', 'surf']);
    expect(repeated.standings.find(row => row.name === 'Noor')?.score).toBe(0);
    expect(repeated.standings.find(row => row.name === 'Ava')?.score).toBe(1);
    expect(repeated.standings.find(row => row.name === 'Leo')?.score).toBe(1);
  });

  it('treats punctuation and spacing as the same word', () => {
    const started = createGame(baseConfig());
    const repeated = publicView(submitWord(submitWord(started, 'p1', 'wave'), 'p2', '  Wave. '));
    expect(repeated.outcome).toBe('repeat');
    expect(repeated.loserName).toBe('Leo');
  });

  it('ends the round when the active player stalls', () => {
    const started = createGame(baseConfig());
    const stalled = publicView(stall(submitWord(started, 'p1', 'tide'), 'p2'));
    expect(stalled.outcome).toBe('stall');
    expect(stalled.loserName).toBe('Leo');
    expect(stalled.failedWord).toBeNull();
    expect(stalled.standings.find(row => row.name === 'Ava')?.score).toBe(1);
    expect(stalled.standings.find(row => row.name === 'Noor')?.score).toBe(1);
    expect(stalled.standings.find(row => row.name === 'Leo')?.score).toBe(0);
  });

  it('rejects a word from the wrong player and a blank call', () => {
    const started = createGame(baseConfig());
    expect(() => submitWord(started, 'p2', 'sand')).toThrow();
    expect(() => stall(started, 'p3')).toThrow();
    expect(() => submitWord(started, 'p1', '!!!')).toThrow();
    expect(() => submitWord(started, 'p1', 'a very long unrelated phrase')).toThrow();
    expect(publicView(started).phase).toBe('TURN');
  });

  it('rotates the opening player and the starter word on the next round', () => {
    let state = stall(createGame(baseConfig()), 'p1');
    state = advance(state);
    const view = publicView(state);
    expect(view.phase).toBe('TURN');
    expect(view.currentRound).toBe(2);
    expect(view.starter).toBe('Fire');
    expect(view.activePlayerName).toBe('Leo');
    expect(view.standings.find(row => row.name === 'Leo')?.score).toBe(1);
  });

  it('names the winners after the last round and can start over', () => {
    let state = stall(createGame(baseConfig({ totalRounds: 1 })), 'p1');
    const over = publicView(advance(state));
    expect(over.phase).toBe('GAME_OVER');
    expect(over.winners).toEqual(['Leo', 'Noor']);
    expect(over.log).toHaveLength(1);
    expect(over.log?.[0].outcome).toBe('stall');
    expect(over.log?.[0].loserName).toBe('Ava');

    const again = publicView(resetGame(state));
    expect(again.phase).toBe('TURN');
    expect(again.currentRound).toBe(1);
    expect(again.starter).toBe('Ocean');
    expect(again.standings.every(row => row.score === 0)).toBe(true);
  });
});
