import {
  confirmHandoff,
  createGame,
  nextRound,
  passGuess,
  publicView,
  revealToGuesser,
  submitClue,
  submitGuess
} from '../JustOneEngine';
import { JustOneConfig, JustOneGameState, SecretWord } from '../JustOneTypes';
import { JUST_ONE_WORDS } from '../words';
import { normalizeWord } from '../JustOneUtils';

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
  { id: 'p3', name: 'Noor' },
  { id: 'p4', name: 'Sam' }
];

const words: SecretWord[] = [
  { id: 'castle', text: 'castle' },
  { id: 'river', text: 'river' },
  { id: 'comet', text: 'comet' }
];

function baseConfig(overrides: Partial<JustOneConfig> = {}): JustOneConfig {
  return {
    players,
    totalRounds: 2,
    words,
    rng: () => 0.99,
    ...overrides
  };
}

function clueRound(state: JustOneGameState, clues: string[]): JustOneGameState {
  let next = state;
  clues.forEach(clue => {
    next = submitClue(confirmHandoff(next), clue);
  });
  return next;
}

describe('Just One words', () => {
  it('ships a deck of distinct one-word secrets', () => {
    expect(JUST_ONE_WORDS.length).toBeGreaterThan(60);
    expect(new Set(JUST_ONE_WORDS.map(word => word.id)).size).toBe(JUST_ONE_WORDS.length);
    expect(new Set(JUST_ONE_WORDS.map(word => normalizeWord(word.text))).size).toBe(JUST_ONE_WORDS.length);
  });
});

describe('JustOneEngine', () => {
  it('needs a guesser plus at least two clue givers', () => {
    expect(() => createGame(baseConfig({ players: players.slice(0, 2) }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 0 }))).toThrow();
    expect(() => createGame(baseConfig({
      players: [...players, { id: 'p1', name: 'Kai' }]
    }))).toThrow();
  });

  it('hides the secret word until a clue giver is looking', () => {
    const state = createGame(baseConfig());
    const hidden = publicView(state);
    expect(hidden.phase).toBe('CLUE_HANDOFF');
    expect(hidden.secretWord).toBeNull();
    expect(hidden.guesserClues).toBeNull();
    expect(hidden.activePlayer?.name).toBe('Leo');
    expect(hidden.guesserName).toBe('Ava');

    const writing = publicView(confirmHandoff(state));
    expect(writing.secretWord).toBe('castle');
    expect(writing.kept).toBeNull();
  });

  it('wipes duplicate clues and clues that give the word away', () => {
    const duplicates = publicView(clueRound(createGame(baseConfig()), ['tower', 'Tower!', 'moat']));
    expect(duplicates.phase).toBe('WIPE');
    expect(duplicates.secretWord).toBe('castle');
    expect(duplicates.kept).toEqual([
      { playerName: 'Sam', text: 'moat', reason: 'kept' }
    ]);
    expect(duplicates.removed).toEqual([
      { playerName: 'Leo', text: 'tower', reason: 'duplicate' },
      { playerName: 'Noor', text: 'Tower!', reason: 'duplicate' }
    ]);

    const close = publicView(clueRound(createGame(baseConfig()), ['castles', 'drawbridge', 'flag']));
    expect(close.removed).toEqual([
      { playerName: 'Leo', text: 'castles', reason: 'too_close' }
    ]);
    expect(close.kept?.map(clue => clue.text)).toEqual(['drawbridge', 'flag']);

    const guess = publicView(confirmHandoff(revealToGuesser(
      clueRound(createGame(baseConfig()), ['tower', 'Tower!', 'moat'])
    )));
    expect(guess.phase).toBe('GUESS');
    expect(guess.secretWord).toBeNull();
    expect(guess.kept).toBeNull();
    expect(guess.removed).toBeNull();
    expect(guess.guesserClues).toEqual(['moat']);
    expect(guess.activePlayer?.name).toBe('Ava');
  });

  it('lets the guesser score only from the clues that remain', () => {
    let state = clueRound(createGame(baseConfig()), ['drawbridge', 'king', 'flag']);
    expect(publicView(state).removed).toEqual([]);
    state = submitGuess(confirmHandoff(revealToGuesser(state)), 'Castle!');
    expect(state.phase).toBe('ROUND_RESULT');
    expect(state.correct).toBe(true);
    expect(state.score).toBe(1);
    expect(state.players.find(player => player.id === 'p1')?.solves).toBe(1);

    state = nextRound(state);
    expect(state.phase).toBe('CLUE_HANDOFF');
    expect(state.word.text).toBe('river');
    expect(publicView(state).guesserName).toBe('Leo');
    expect(publicView(confirmHandoff(state)).activePlayer?.name).toBe('Noor');
  });

  it('scores a miss and a passed guess as zero', () => {
    let missed = clueRound(createGame(baseConfig()), ['stone', 'banner', 'gate']);
    missed = submitGuess(confirmHandoff(revealToGuesser(missed)), 'palace');
    expect(missed.correct).toBe(false);
    expect(missed.score).toBe(0);

    let passed = clueRound(createGame(baseConfig()), ['stone', 'banner', 'gate']);
    passed = passGuess(confirmHandoff(revealToGuesser(passed)));
    expect(passed.guess).toBeNull();
    expect(passed.score).toBe(0);
  });

  it('still lets the guesser try when every clue is wiped', () => {
    let state = clueRound(createGame(baseConfig({ players: players.slice(0, 3) })), ['castle', 'castle']);
    expect(publicView(state).kept).toEqual([]);
    state = confirmHandoff(revealToGuesser(state));
    expect(publicView(state).guesserClues).toEqual([]);
    state = submitGuess(state, 'castle');
    expect(state.correct).toBe(true);
  });

  it('rejects a clue or guess that is more than one word', () => {
    const writing = confirmHandoff(createGame(baseConfig()));
    expect(() => submitClue(writing, 'stone wall')).toThrow();
    expect(() => submitClue(writing, '   ')).toThrow();
    const guessing = confirmHandoff(revealToGuesser(clueRound(createGame(baseConfig()), ['a', 'b', 'c'])));
    expect(() => submitGuess(guessing, 'old castle')).toThrow();
  });

  it('ends after the last round and keeps the word hidden from the scoreboard list until then', () => {
    let state = createGame(baseConfig({ totalRounds: 1 }));
    state = nextRound(submitGuess(confirmHandoff(revealToGuesser(clueRound(state, ['a', 'b', 'c']))), 'nope'));
    expect(state.phase).toBe('GAME_OVER');
    const view = publicView(state);
    expect(view.log).toEqual([{ word: 'castle', guesserName: 'Ava', correct: false }]);
    expect(view.secretWord).toBeNull();
  });
});
