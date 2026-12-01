import {
  advance,
  castVote,
  createGame,
  finishTimer,
  publicView,
  resetGame,
  startTimer
} from '../SevenSecondEngine';
import { SevenSecondConfig, SevenSecondGameState, TensionVerdict } from '../SevenSecondTypes';

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
interface JestMatchers {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toThrow(expected?: unknown): void;
  toBeNull(): void;
}
declare function expect(value: unknown): JestMatchers;

const players = [
  { id: 'p1', name: 'Ava' },
  { id: 'p2', name: 'Leo' },
  { id: 'p3', name: 'Mina' },
  { id: 'p4', name: 'Owen' }
];

function config(totalRounds = 2, count = 3): SevenSecondConfig {
  return {
    players: players.slice(0, count),
    totalRounds,
    challenges: [{ id: 'eyes', text: 'Hold eye contact. No laughing.' }],
    rng: () => 0
  };
}

function vote(state: SevenSecondGameState, verdicts: TensionVerdict[]): SevenSecondGameState {
  let current = finishTimer(startTimer(state));
  verdicts.forEach(verdict => {
    const voterId = current.voterIds[current.voterIndex];
    current = castVote(current, voterId, verdict);
  });
  return current;
}

describe('SevenSecondEngine', () => {
  it('deals a pair and a seven-second challenge', () => {
    const view = publicView(startTimer(createGame(config())));
    expect(view.phase).toBe('TIMER');
    expect(view.pairNames).toEqual(['Ava', 'Leo']);
    expect(view.challenge).toBe('Hold eye contact. No laughing.');
    expect(view.seconds).toBe(7);
  });

  it('gives both players a point when the room passes', () => {
    const view = publicView(vote(createGame(config(1)), ['pass']));
    expect(view.phase).toBe('RESULT');
    expect(view.passed).toBe(true);
    expect(view.seats.find(seat => seat.name === 'Ava')?.points).toBe(1);
    expect(view.seats.find(seat => seat.name === 'Leo')?.drinks).toBe(0);
  });

  it('makes both players drink on a fail or a tie', () => {
    const failed = publicView(vote(createGame(config(1)), ['fail']));
    expect(failed.passed).toBe(false);
    expect(failed.seats.find(seat => seat.name === 'Ava')?.drinks).toBe(1);

    const tied = publicView(vote(createGame(config(1, 4)), ['pass', 'fail']));
    expect(tied.passed).toBe(false);
    expect(tied.passVotes).toBe(1);
    expect(tied.failVotes).toBe(1);
    expect(tied.seats.find(seat => seat.name === 'Leo')?.drinks).toBe(1);
  });

  it('rotates the pair and can reset', () => {
    const next = publicView(advance(vote(createGame(config()), ['pass'])));
    expect(next.phase).toBe('BRIEF');
    expect(next.pairNames).toEqual(['Leo', 'Mina']);
    const fresh = publicView(resetGame(vote(createGame(config(1)), ['fail'])));
    expect(fresh.seats.every(seat => seat.points === 0 && seat.drinks === 0)).toBe(true);
  });

  it('rejects a short room and an early vote', () => {
    expect(() => createGame({ ...config(), players: players.slice(0, 2) })).toThrow();
    expect(() => castVote(createGame(config()), 'p3', 'pass')).toThrow();
  });
});
