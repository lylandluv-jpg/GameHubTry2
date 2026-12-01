import {
  beginWriting,
  castVote,
  confirmHandoff,
  createGame,
  nextRound,
  publicView,
  resetGame,
  submitFlag
} from '../RedFlagEngine';
import { DATE_IDEAS } from '../dates';
import { RedFlagConfig, RedFlagGameState } from '../RedFlagTypes';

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

const sampleDates = [
  { id: 'a', text: 'Rooftop noodles.' },
  { id: 'b', text: 'Mini golf.' },
  { id: 'c', text: 'A bookstore.' },
  { id: 'd', text: 'Late bowling.' }
];

function baseConfig(overrides: Partial<RedFlagConfig> = {}): RedFlagConfig {
  return {
    players,
    totalRounds: 2,
    dates: sampleDates,
    rng: () => 0,
    ...overrides
  };
}

function writeAll(state: RedFlagGameState, notes: { text: string; dateId: string }[]): RedFlagGameState {
  let next = beginWriting(state);
  notes.forEach(note => {
    next = submitFlag(confirmHandoff(next), note.text, note.dateId);
  });
  return next;
}

describe('Red Flag dates', () => {
  it('ships a unique deck of date ideas', () => {
    expect(DATE_IDEAS.length).toBeGreaterThan(30);
    expect(new Set(DATE_IDEAS.map(item => item.id)).size).toBe(DATE_IDEAS.length);
    expect(new Set(DATE_IDEAS.map(item => item.text)).size).toBe(DATE_IDEAS.length);
  });
});

describe('RedFlagEngine', () => {
  it('rejects a room that cannot hide a dealbreaker', () => {
    expect(() => createGame(baseConfig({ players: players.slice(0, 2) }))).toThrow();
    expect(() => createGame(baseConfig({ dates: sampleDates.slice(0, 1) }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 9 }))).toThrow();
  });

  it('deals two dates and hides dealbreakers until everyone has written', () => {
    const state = createGame(baseConfig());
    expect(state.dates).toHaveLength(2);
    expect(state.dates[0].id === state.dates[1].id).toBe(false);
    let writing = submitFlag(confirmHandoff(beginWriting(state)), 'Brings a foghorn', state.dates[0].id);
    expect(publicView(writing).dates.every(date => date.flags.length === 0)).toBe(true);
    expect(() => submitFlag(confirmHandoff(beginWriting(createGame(baseConfig()))), '   ', state.dates[0].id)).toThrow();
    expect(() => submitFlag(confirmHandoff(beginWriting(state)), 'nope', 'missing')).toThrow();
  });

  it('scores the players whose dealbreaker is on the date the room would still take', () => {
    const dealt = createGame(baseConfig());
    const [first, second] = dealt.dates;
    let state = writeAll(dealt, [
      { text: 'Narrates the menu', dateId: first.id },
      { text: 'Only whispers', dateId: first.id },
      { text: 'Brings a whiteboard', dateId: second.id }
    ]);
    expect(publicView(confirmHandoff(state)).dates.every(date => date.flags.every(flag => flag.authorName === null))).toBe(true);
    state = castVote(confirmHandoff(state), first.id);
    state = castVote(confirmHandoff(state), first.id);
    state = castVote(confirmHandoff(state), second.id);
    expect(state.chosenDateId).toBe(first.id);
    expect(state.players.find(player => player.id === 'p1')?.score).toBe(1);
    expect(state.players.find(player => player.id === 'p2')?.score).toBe(1);
    expect(state.players.find(player => player.id === 'p3')?.score).toBe(0);
    const revealed = publicView(state);
    expect(revealed.dates.find(date => date.id === first.id)?.chosen).toBe(true);
    expect(revealed.dates.every(date => date.flags.every(flag => flag.authorName !== null))).toBe(true);
  });

  it('scores nobody when the vote ties', () => {
    const four = [...players, { id: 'p4', name: 'Sam' }];
    const dealt = createGame(baseConfig({ players: four }));
    const [first, second] = dealt.dates;
    let state = writeAll(dealt, [
      { text: 'One', dateId: first.id },
      { text: 'Two', dateId: first.id },
      { text: 'Three', dateId: second.id },
      { text: 'Four', dateId: second.id }
    ]);
    [first.id, first.id, second.id, second.id].forEach(dateId => {
      state = castVote(confirmHandoff(state), dateId);
    });
    expect(state.chosenDateId).toBeNull();
    expect(state.players.every(player => player.score === 0)).toBe(true);
    expect(publicView(state).tied).toBe(true);
  });

  it('does not repeat a date pair and can start over', () => {
    const dealt = createGame(baseConfig());
    const firstPair = dealt.dates.map(date => date.id);
    let state = writeAll(dealt, dealt.dates.concat(dealt.dates[0]).slice(0, 3).map((date, index) => ({
      text: `Flag ${index}`,
      dateId: date.id
    })));
    state = castVote(confirmHandoff(state), dealt.dates[0].id);
    state = castVote(confirmHandoff(state), dealt.dates[0].id);
    state = castVote(confirmHandoff(state), dealt.dates[0].id);
    state = nextRound(state);
    const secondPair = state.dates.map(date => date.id);
    secondPair.forEach(id => {
      expect(firstPair.includes(id)).toBe(false);
    });
    state = writeAll(state, [
      { text: 'A', dateId: state.dates[0].id },
      { text: 'B', dateId: state.dates[0].id },
      { text: 'C', dateId: state.dates[1].id }
    ]);
    state = castVote(confirmHandoff(state), secondPair[0]);
    state = castVote(confirmHandoff(state), secondPair[0]);
    state = castVote(confirmHandoff(state), secondPair[0]);
    expect(state.phase).toBe('RESULT');
    const finished = nextRound(state);
    expect(finished.phase).toBe('GAME_OVER');
    const restarted = resetGame(finished);
    expect(restarted.phase).toBe('DATES');
    expect(restarted.players.every(player => player.score === 0)).toBe(true);
  });
});
