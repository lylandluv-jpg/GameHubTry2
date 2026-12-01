import {
  advance,
  confirmHandoff,
  createGame,
  deliverTo,
  optOut,
  publicView,
  resetGame
} from '../FlirtOrFaultEngine';
import { FlirtOrFaultConfig, FlirtOrFaultLine } from '../FlirtOrFaultTypes';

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
  { id: 'p2', name: 'Leo' }
];

const lines: FlirtOrFaultLine[] = [
  { id: 'a', text: 'Test line one', sips: 1 },
  { id: 'b', text: 'Test line two', sips: 2 }
];

function baseConfig(): FlirtOrFaultConfig {
  return { players, totalRounds: 2, lines, rng: () => 0.99 };
}

describe('FlirtOrFaultEngine', () => {
  it('rotates performers and deals a line', () => {
    const view = publicView(confirmHandoff(createGame(baseConfig())));
    expect(view.phase).toBe('DELIVER');
    expect(view.performerName).toBe('Ava');
    expect(view.line).toBe('Test line one');
    expect(view.optOutSips).toBe(1);
  });

  it('records a delivery without a drink', () => {
    const result = publicView(deliverTo(confirmHandoff(createGame({ ...baseConfig(), totalRounds: 1 })), 'p2'));
    expect(result.phase).toBe('RESULT');
    expect(result.targetName).toBe('Leo');
    expect(result.drank).toBe(false);
    expect(result.seats.find(row => row.name === 'Ava')?.drinks).toBe(0);
  });

  it('adds sips when the performer opts out', () => {
    const result = publicView(optOut(confirmHandoff(createGame({ ...baseConfig(), totalRounds: 1, lines: [lines[1]] }))));
    expect(result.drank).toBe(true);
    expect(result.seats.find(row => row.name === 'Ava')?.drinks).toBe(2);
  });

  it('moves to the next performer', () => {
    let state = deliverTo(confirmHandoff(createGame(baseConfig())), 'p2');
    const next = publicView(advance(state));
    expect(next.phase).toBe('PERFORMER_HANDOFF');
    expect(next.performerName).toBe('Leo');
    expect(publicView(resetGame(state)).seats.every(row => row.drinks === 0)).toBe(true);
  });

  it('blocks delivering to yourself', () => {
    expect(() => deliverTo(confirmHandoff(createGame(baseConfig())), 'p1')).toThrow();
  });
});