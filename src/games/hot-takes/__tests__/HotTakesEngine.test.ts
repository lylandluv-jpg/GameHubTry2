import {
  beginVoting,
  castJudgment,
  castVote,
  confirmHandoff,
  continueFromSplit,
  createGame,
  finishDefense,
  nextRound,
  publicView,
  resetGame
} from '../HotTakesEngine';
import { HotTake, HotTakesConfig, HotTakesGameState, HotTakesSide } from '../HotTakesTypes';
import { HOT_TAKES } from '../takes';

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
interface JestMatchers {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toThrow(expected?: unknown): void;
  toBeGreaterThan(expected: number): void;
  toBeNull(): void;
  toContain(expected: unknown): void;
}
declare function expect(value: unknown): JestMatchers;

const players = [
  { id: 'p1', name: 'Ava' },
  { id: 'p2', name: 'Leo' },
  { id: 'p3', name: 'Noor' }
];

const sampleTakes: HotTake[] = [
  { id: 'a', heat: 'MILD', text: 'First take.' },
  { id: 'b', heat: 'MILD', text: 'Second take.' }
];

function baseConfig(overrides: Partial<HotTakesConfig> = {}): HotTakesConfig {
  return {
    players,
    totalRounds: 2,
    heats: ['MILD'],
    takes: sampleTakes,
    rng: () => 0,
    ...overrides
  };
}

function voteAll(state: HotTakesGameState, sides: HotTakesSide[]): HotTakesGameState {
  let next = beginVoting(state);
  sides.forEach(side => {
    next = castVote(confirmHandoff(next), side);
  });
  return next;
}

describe('Hot Takes deck', () => {
  it('ships a unique take for every heat', () => {
    expect(HOT_TAKES.length).toBeGreaterThan(50);
    (['MILD', 'SPICY', 'UNCENSORED'] as const).forEach(heat => {
      expect(HOT_TAKES.filter(item => item.heat === heat).length).toBeGreaterThan(15);
    });
    expect(new Set(HOT_TAKES.map(item => item.id)).size).toBe(HOT_TAKES.length);
    expect(new Set(HOT_TAKES.map(item => item.text)).size).toBe(HOT_TAKES.length);
  });
});

describe('HotTakesEngine', () => {
  it('rejects a room that cannot produce a minority', () => {
    expect(() => createGame(baseConfig({ players: players.slice(0, 2) }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 0 }))).toThrow();
    expect(() => createGame(baseConfig({ heats: [] }))).toThrow();
    expect(() => createGame(baseConfig({
      players: [
        ...players,
        { id: 'p1', name: 'Sam' }
      ]
    }))).toThrow();
  });

  it('keeps votes hidden until every player has picked a side', () => {
    let state = beginVoting(createGame(baseConfig()));
    state = castVote(confirmHandoff(state), 'AGREE');
    const hidden = publicView(state);
    expect(hidden.phase).toBe('VOTE_HANDOFF');
    expect(hidden.agreeNames).toBeNull();
    expect(hidden.disagreeNames).toBeNull();
    expect(hidden.activePlayer?.name).toBe('Leo');
  });

  it('sends the smaller side to defend and scores them when the majority is convinced', () => {
    let state = voteAll(createGame(baseConfig()), ['AGREE', 'DISAGREE', 'DISAGREE']);
    expect(state.phase).toBe('SPLIT');
    expect(state.split).toBe('MINORITY');
    expect(state.minoritySide).toBe('AGREE');
    expect(state.defenderIds).toEqual(['p1']);

    state = finishDefense(confirmHandoff(continueFromSplit(state)));
    state = castJudgment(confirmHandoff(state), true);
    expect(state.phase).toBe('JUDGE_HANDOFF');
    state = castJudgment(confirmHandoff(state), true);
    expect(state.defenseLanded).toBe(true);
    expect(state.players.find(player => player.id === 'p1')?.score).toBe(1);
    expect(state.players.find(player => player.id === 'p2')?.score).toBe(0);
    expect(publicView(state).pointsAwarded).toEqual(['Ava']);
  });

  it('withholds the point when the majority vote ties', () => {
    const state = voteAll(createGame(baseConfig()), ['AGREE', 'DISAGREE', 'DISAGREE']);
    let judged = finishDefense(confirmHandoff(continueFromSplit(state)));
    judged = castJudgment(confirmHandoff(judged), true);
    judged = castJudgment(confirmHandoff(judged), false);
    expect(judged.defenseLanded).toBe(false);
    expect(judged.players.every(player => player.score === 0)).toBe(true);
  });

  it('skips the defense on a deadlock and on a unanimous room', () => {
    const four = [
      ...players,
      { id: 'p4', name: 'Sam' }
    ];
    const deadlock = continueFromSplit(voteAll(createGame(baseConfig({ players: four })), ['AGREE', 'AGREE', 'DISAGREE', 'DISAGREE']));
    expect(deadlock.phase).toBe('ROUND_RESULT');
    expect(deadlock.split).toBe('DEADLOCK');

    const unanimous = continueFromSplit(voteAll(createGame(baseConfig()), ['AGREE', 'AGREE', 'AGREE']));
    expect(unanimous.phase).toBe('ROUND_RESULT');
    expect(unanimous.split).toBe('UNANIMOUS');
    expect(unanimous.players.every(player => player.score === 0)).toBe(true);
  });

  it('ends after the last round and can start over', () => {
    let state = continueFromSplit(voteAll(createGame(baseConfig({ totalRounds: 1 })), ['AGREE', 'AGREE', 'AGREE']));
    state = nextRound(state);
    expect(state.phase).toBe('GAME_OVER');
    const restarted = resetGame(state);
    expect(restarted.phase).toBe('REVEAL');
    expect(restarted.currentRound).toBe(1);
    expect(restarted.players.every(player => player.score === 0)).toBe(true);
  });

  it('does not repeat a take until the deck is used up', () => {
    let state = createGame(baseConfig({ totalRounds: 2 }));
    const first = state.take?.id;
    state = nextRound(continueFromSplit(voteAll(state, ['AGREE', 'AGREE', 'AGREE'])));
    expect(state.take?.id === first).toBe(false);
    expect(state.usedTakeIds).toContain(first);
  });
});
