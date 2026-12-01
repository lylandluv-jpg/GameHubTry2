import {
  confirmHandoff,
  createGame,
  nextRound,
  pickRank,
  publicView,
  resetGame
} from '../RankTheRoomEngine';
import { RankTheRoomConfig, RankTheRoomPrompt } from '../RankTheRoomTypes';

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

const prompts: RankTheRoomPrompt[] = [
  { id: 'flirt', text: 'Best flirt' },
  { id: 'text', text: 'Worst text-back' }
];

function baseConfig(overrides: Partial<RankTheRoomConfig> = {}): RankTheRoomConfig {
  return {
    players,
    totalRounds: 1,
    prompts,
    rng: () => 0.99,
    ...overrides
  };
}

function rankAll(
  state: ReturnType<typeof createGame>,
  orders: string[][]
): ReturnType<typeof createGame> {
  let next = state;
  orders.forEach(order => {
  next = confirmHandoff(next);
    order.forEach(targetId => {
      next = pickRank(next, targetId);
    });
  });
  return next;
}

describe('RankTheRoomEngine', () => {
  it('collects secret orders without showing the map early', () => {
    const view = publicView(createGame(baseConfig()));
    expect(view.phase).toBe('RANK_HANDOFF');
    expect(view.prompt).toBeTruthy();
    expect(view.slots).toBeNull();
    expect(() => createGame({ players: players.slice(0, 2), totalRounds: 1 })).toThrow();
  });

  it('shows agreement when the room matches on #1', () => {
    const revealed = publicView(rankAll(createGame(baseConfig()), [
      ['p2', 'p3'],
      ['p3', 'p1'],
      ['p2', 'p1']
    ]));
    expect(revealed.phase).toBe('REVEAL');
    expect(revealed.slots?.[0].leaderName).toBe('Leo');
    expect(revealed.slots?.[0].votes).toBe(2);
  });

  it('shows a split when votes tie on a slot', () => {
    const revealed = publicView(rankAll(createGame(baseConfig()), [
      ['p3', 'p2'],
      ['p1', 'p3'],
      ['p2', 'p1']
    ]));
    expect(revealed.slots?.[0].split).toBe(true);
    expect(revealed.slots?.[0].runners).toHaveLength(3);
  });

  it('advances prompts and can reset', () => {
    const after = publicView(nextRound(rankAll(createGame(baseConfig({ totalRounds: 2 })), [
      ['p2', 'p3'],
      ['p3', 'p1'],
      ['p2', 'p1']
    ])));
    expect(after.phase).toBe('RANK_HANDOFF');
    expect(after.currentRound).toBe(2);
    expect(publicView(resetGame(createGame(baseConfig()))).currentRound).toBe(1);
  });
});