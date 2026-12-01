import {
  beginWriting,
  castVote,
  confirmHandoff,
  createGame,
  nextRound,
  publicView,
  resetGame,
  startVoting,
  submitAnswer
} from '../PunchlinesEngine';
import { PUNCHLINE_PROMPTS } from '../prompts';
import { PunchlinesConfig, PunchlinesGameState } from '../PunchlinesTypes';

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
interface JestMatchers {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toThrow(expected?: unknown): void;
  toBeGreaterThan(expected: number): void;
  toBeNull(): void;
}
declare function expect(value: unknown): JestMatchers;

const players = [
  { id: 'p1', name: 'Ava' },
  { id: 'p2', name: 'Leo' },
  { id: 'p3', name: 'Noor' }
];

const samplePrompts = [
  { id: 'a', text: 'First prompt.' },
  { id: 'b', text: 'Second prompt.' }
];

function baseConfig(overrides: Partial<PunchlinesConfig> = {}): PunchlinesConfig {
  return {
    players,
    totalRounds: 2,
    prompts: samplePrompts,
    rng: () => 0,
    ...overrides
  };
}

function writeAll(state: PunchlinesGameState, texts: string[]): PunchlinesGameState {
  let next = beginWriting(state);
  texts.forEach(text => {
    next = submitAnswer(confirmHandoff(next), text);
  });
  return next;
}

function voteForOthers(state: PunchlinesGameState): PunchlinesGameState {
  let next = startVoting(state);
  state.players.forEach(() => {
    next = confirmHandoff(next);
    const voterId = next.players[next.voterIndex].id;
    const choice = next.entries.find(entry => entry.playerId !== voterId);
    if (!choice) {
      throw new Error('missing choice');
    }
    next = castVote(next, choice.id);
  });
  return next;
}

describe('Punchlines prompts', () => {
  it('ships an original unique deck', () => {
    expect(PUNCHLINE_PROMPTS.length).toBeGreaterThan(40);
    expect(new Set(PUNCHLINE_PROMPTS.map(item => item.id)).size).toBe(PUNCHLINE_PROMPTS.length);
    expect(new Set(PUNCHLINE_PROMPTS.map(item => item.text)).size).toBe(PUNCHLINE_PROMPTS.length);
    PUNCHLINE_PROMPTS.forEach(prompt => {
      expect(prompt.text.length).toBeGreaterThan(10);
    });
  });
});

describe('PunchlinesEngine', () => {
  it('rejects a room that is too small to vote anonymously', () => {
    expect(() => createGame(baseConfig({ players: players.slice(0, 2) }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 0 }))).toThrow();
    expect(() => createGame(baseConfig({ prompts: [] }))).toThrow();
  });

  it('keeps answers anonymous until every vote is locked', () => {
    let state = confirmHandoff(beginWriting(createGame(baseConfig())));
    state = submitAnswer(state, 'A bakery called Oops');
    expect(publicView(state).answers).toEqual([]);
    state = writeAll(createGame(baseConfig()), ['One', 'Two', 'Three']);
    const reading = publicView(state);
    expect(reading.phase).toBe('READ');
    expect(reading.answers.every(answer => answer.authorName === null && answer.votes === null)).toBe(true);

    state = confirmHandoff(startVoting(state));
    expect(publicView(state).answers.every(answer => answer.authorName === null)).toBe(true);
    const own = state.entries.find(entry => entry.playerId === 'p1');
    expect(() => castVote(state, own?.id ?? '')).toThrow();
  });

  it('rejects a blank answer and a line that is too long', () => {
    const writing = confirmHandoff(beginWriting(createGame(baseConfig())));
    expect(() => submitAnswer(writing, '   ')).toThrow();
    expect(() => submitAnswer(writing, 'a'.repeat(81))).toThrow();
  });

  it('awards one point per vote and then reveals the authors', () => {
    let state = writeAll(createGame(baseConfig()), ['One', 'Two', 'Three']);
    state = startVoting(state);
    state = confirmHandoff(state);
    const avaChoice = state.entries.find(entry => entry.playerId === 'p2');
    state = castVote(state, avaChoice?.id ?? '');
    expect(publicView(state).answers).toEqual([]);
    state = confirmHandoff(state);
    const leoChoice = state.entries.find(entry => entry.playerId === 'p1');
    state = castVote(state, leoChoice?.id ?? '');
    state = confirmHandoff(state);
    const noorChoice = state.entries.find(entry => entry.playerId === 'p1');
    state = castVote(state, noorChoice?.id ?? '');
    expect(state.phase).toBe('RESULT');
    const revealed = publicView(state);
    expect(revealed.answers.every(answer => answer.authorName !== null)).toBe(true);
    expect(state.players.find(player => player.id === 'p1')?.score).toBe(2);
    expect(state.players.find(player => player.id === 'p2')?.score).toBe(1);
    expect(state.players.find(player => player.id === 'p3')?.score).toBe(0);
  });

  it('does not repeat a prompt and can start over', () => {
    let state = voteForOthers(writeAll(createGame(baseConfig()), ['One', 'Two', 'Three']));
    const first = state.prompt?.id;
    state = nextRound(state);
    expect(state.prompt?.id === first).toBe(false);
    state = nextRound(voteForOthers(writeAll(state, ['Four', 'Five', 'Six'])));
    expect(state.phase).toBe('GAME_OVER');
    const restarted = resetGame(state);
    expect(restarted.phase).toBe('PROMPT');
    expect(restarted.players.every(player => player.score === 0)).toBe(true);
  });
});
