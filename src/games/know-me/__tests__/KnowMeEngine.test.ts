import {
  confirmHandoff,
  createGame,
  nextRound,
  publicView,
  resetGame,
  submitAnswer,
  submitGuess
} from '../KnowMeEngine';
import { KnowMeConfig, KnowMeGameState, KnowMeQuestion } from '../KnowMeTypes';
import { KNOW_ME_QUESTIONS } from '../questions';
import { fillPrompt } from '../KnowMeUtils';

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

const questions: KnowMeQuestion[] = [
  {
    id: 'food',
    prompt: 'What is {name}\'s comfort food?',
    options: [
      { id: 'pizza', label: 'Pizza' },
      { id: 'noodles', label: 'Noodles' }
    ]
  },
  {
    id: 'clock',
    prompt: 'Is {name} a night owl?',
    options: [
      { id: 'yes', label: 'Yes' },
      { id: 'no', label: 'No' }
    ]
  }
];

function baseConfig(overrides: Partial<KnowMeConfig> = {}): KnowMeConfig {
  return {
    players,
    totalRounds: 2,
    questions,
    rng: () => 0.99,
    ...overrides
  };
}

function playRound(state: KnowMeGameState, guesses: string[], answer: string): KnowMeGameState {
  let next = state;
  guesses.forEach(guess => {
    next = submitGuess(confirmHandoff(next), guess);
  });
  return submitAnswer(confirmHandoff(next), answer);
}

describe('How Well Do You Know Me questions', () => {
  it('ships a friend-group deck that names the subject', () => {
    expect(KNOW_ME_QUESTIONS.length).toBeGreaterThan(30);
    expect(new Set(KNOW_ME_QUESTIONS.map(question => question.id)).size).toBe(KNOW_ME_QUESTIONS.length);
    KNOW_ME_QUESTIONS.forEach(question => {
      expect(question.prompt.includes('{name}')).toBe(true);
      expect(question.options.length).toBeGreaterThan(2);
    });
    expect(fillPrompt('How late is {name}?', 'Sam')).toBe('How late is Sam?');
  });
});

describe('KnowMeEngine', () => {
  it('accepts a pair or a group and rejects a broken setup', () => {
    expect(publicView(createGame(baseConfig({ players: players.slice(0, 2) }))).guessCount).toBe(1);
    expect(() => createGame(baseConfig({ players: players.slice(0, 1) }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 0 }))).toThrow();
    expect(() => createGame(baseConfig({
      players: [...players, { id: 'p1', name: 'Kai' }]
    }))).toThrow();
    expect(() => createGame(baseConfig({
      questions: [{ id: 'bad', prompt: 'No subject here', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] }]
    }))).toThrow();
  });

  it('hides every guess until the subject has answered', () => {
    const state = createGame(baseConfig());
    const hidden = publicView(state);
    expect(hidden.phase).toBe('PREDICT_HANDOFF');
    expect(hidden.subjectName).toBe('Ava');
    expect(hidden.activePlayer?.name).toBe('Leo');
    expect(hidden.prompt).toBeNull();
    expect(hidden.guesses).toBeNull();
    expect(hidden.answerLabel).toBeNull();

    const writing = publicView(confirmHandoff(state));
    expect(writing.phase).toBe('PREDICT');
    expect(writing.prompt).toBe('What is Ava\'s comfort food?');
    expect(writing.options?.map(option => option.id)).toEqual(['pizza', 'noodles']);
    expect(writing.guesses).toBeNull();

    const second = publicView(submitGuess(confirmHandoff(state), 'pizza'));
    expect(second.phase).toBe('PREDICT_HANDOFF');
    expect(second.activePlayer?.name).toBe('Noor');
    expect(second.prompt).toBeNull();
    expect(second.guesses).toBeNull();
  });

  it('scores only the predictors who match the subject', () => {
    const reveal = publicView(playRound(createGame(baseConfig()), ['pizza', 'noodles'], 'pizza'));
    expect(reveal.phase).toBe('REVEAL');
    expect(reveal.answerLabel).toBe('Pizza');
    expect(reveal.hits).toBe(1);
    expect(reveal.guesses).toEqual([
      { playerName: 'Leo', label: 'Pizza', hit: true },
      { playerName: 'Noor', label: 'Noodles', hit: false }
    ]);
    expect(reveal.standings).toEqual([
      { name: 'Leo', score: 1 },
      { name: 'Ava', score: 0 },
      { name: 'Noor', score: 0 }
    ]);
    expect(() => submitGuess(playRound(createGame(baseConfig()), ['pizza', 'noodles'], 'pizza'), 'pizza')).toThrow();
    expect(() => submitAnswer(confirmHandoff(createGame(baseConfig())), 'pizza')).toThrow();
    expect(() => submitGuess(confirmHandoff(createGame(baseConfig())), 'tacos')).toThrow();
  });

  it('rotates the subject and crowns the room at the end', () => {
    let state = nextRound(playRound(createGame(baseConfig()), ['pizza', 'noodles'], 'pizza'));
    const second = publicView(state);
    expect(second.phase).toBe('PREDICT_HANDOFF');
    expect(second.currentRound).toBe(2);
    expect(second.subjectName).toBe('Leo');
    expect(second.activePlayer?.name).toBe('Noor');

    state = nextRound(playRound(state, ['yes', 'yes'], 'no'));
    const done = publicView(state);
    expect(done.phase).toBe('GAME_OVER');
    expect(done.log).toEqual([
      {
        round: 1,
        subjectName: 'Ava',
        prompt: 'What is Ava\'s comfort food?',
        answer: 'Pizza',
        hits: 1,
        guesses: 2
      },
      {
        round: 2,
        subjectName: 'Leo',
        prompt: 'Is Leo a night owl?',
        answer: 'No',
        hits: 0,
        guesses: 2
      }
    ]);
    expect(done.standings[0]).toEqual({ name: 'Leo', score: 1 });

    const again = publicView(resetGame(state));
    expect(again.phase).toBe('PREDICT_HANDOFF');
    expect(again.currentRound).toBe(1);
    expect(again.standings.every(standing => standing.score === 0)).toBe(true);
  });
});
