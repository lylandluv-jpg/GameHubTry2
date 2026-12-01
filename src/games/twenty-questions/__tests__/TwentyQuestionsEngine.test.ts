import {
  acceptGuess,
  answerQuestion,
  confirmHandoff,
  createGame,
  missFinalGuess,
  nextRound,
  pickSecret,
  publicView,
  rejectGuess,
  requestGuess,
  resetGame,
  tick
} from '../TwentyQuestionsEngine';
import { Secret, TwentyQuestionsConfig, TwentyQuestionsGameState } from '../TwentyQuestionsTypes';
import { SECRETS } from '../secrets';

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
  { id: 'p2', name: 'Leo' }
];

const sampleSecrets: Secret[] = [
  { id: 'a', category: 'THINGS', text: 'A kite' },
  { id: 'b', category: 'THINGS', text: 'A mug' },
  { id: 'c', category: 'THINGS', text: 'A key' },
  { id: 'd', category: 'THINGS', text: 'A map' },
  { id: 'e', category: 'THINGS', text: 'A lamp' },
  { id: 'f', category: 'THINGS', text: 'A bell' }
];

function baseConfig(overrides: Partial<TwentyQuestionsConfig> = {}): TwentyQuestionsConfig {
  return {
    players,
    totalRounds: 2,
    categories: ['THINGS'],
    timerSeconds: 60,
    secrets: sampleSecrets,
    rng: () => 0,
    ...overrides
  };
}

function ready(state: TwentyQuestionsGameState, secretId?: string): TwentyQuestionsGameState {
  const picking = confirmHandoff(state);
  const id = secretId ?? picking.options[0].id;
  return pickSecret(picking, id);
}

describe('20 Questions deck', () => {
  it('ships a unique secret in every category', () => {
    expect(SECRETS.length).toBeGreaterThan(50);
    (['PEOPLE', 'PLACES', 'THINGS'] as const).forEach(category => {
      expect(SECRETS.filter(item => item.category === category).length).toBeGreaterThan(15);
    });
    expect(new Set(SECRETS.map(item => item.id)).size).toBe(SECRETS.length);
    expect(new Set(SECRETS.map(item => item.text)).size).toBe(SECRETS.length);
  });
});

describe('TwentyQuestionsEngine', () => {
  it('rejects a room that cannot split into a keeper and guessers', () => {
    expect(() => createGame(baseConfig({ players: [players[0]] }))).toThrow();
    expect(() => createGame(baseConfig({ timerSeconds: 30 as never }))).toThrow();
    expect(() => createGame(baseConfig({ categories: [] }))).toThrow();
    expect(() => createGame(baseConfig({ secrets: sampleSecrets.slice(0, 2) }))).toThrow();
  });

  it('hides the secret until the round is revealed', () => {
    const state = ready(createGame(baseConfig()));
    const view = publicView(state);
    expect(view.phase).toBe('QUESTION');
    expect(view.secret).toBeNull();
    expect(view.options).toEqual([]);
    expect(view.keeper.name).toBe('Ava');
    expect(publicView(createGame(baseConfig())).options).toEqual([]);
  });

  it('scores the guessers when they name the secret', () => {
    let state = answerQuestion(ready(createGame(baseConfig())), 'YES');
    state = acceptGuess(requestGuess(state));
    expect(state.phase).toBe('REVEAL');
    expect(state.solved).toBe(true);
    expect(publicView(state).secret?.text).toBe(state.secret?.text);
    expect(state.players.find(player => player.id === 'p2')?.score).toBe(1);
    expect(state.players.find(player => player.id === 'p1')?.score).toBe(0);
  });

  it('spends a question on a wrong guess and returns to the timer', () => {
    let state = requestGuess(ready(createGame(baseConfig())));
    expect(state.phase).toBe('GUESS');
    expect(tick(state).phase).toBe('GUESS');
    state = rejectGuess(state);
    expect(state.phase).toBe('QUESTION');
    expect(state.asked).toBe(1);
    expect(state.timerRemaining).toBe(60);
  });

  it('stops at 20 questions and gives one last guess', () => {
    let state = ready(createGame(baseConfig()));
    for (let count = 0; count < 20; count += 1) {
      state = answerQuestion(state, count % 2 === 0 ? 'YES' : 'NO');
    }
    expect(state.phase).toBe('FINAL_GUESS');
    expect(state.asked).toBe(20);
    expect(() => answerQuestion(state, 'YES')).toThrow();
    state = missFinalGuess(state);
    expect(state.solved).toBe(false);
    expect(state.players.find(player => player.id === 'p1')?.score).toBe(2);
  });

  it('ends the questions when the shared timer hits zero', () => {
    let state = ready(createGame(baseConfig({ timerSeconds: 60 })));
    state = { ...state, timerRemaining: 1 };
    state = tick(state);
    expect(state.phase).toBe('FINAL_GUESS');
    expect(state.timerRemaining).toBe(0);
    state = acceptGuess(state);
    expect(state.players.find(player => player.id === 'p2')?.score).toBe(1);
  });

  it('rotates the keeper and does not deal the same cards again', () => {
    let state = ready(createGame(baseConfig()));
    const firstDeal = state.usedSecretIds.slice();
    state = nextRound(acceptGuess(requestGuess(state)));
    expect(state.phase).toBe('HANDOFF');
    expect(publicView(state).keeper.name).toBe('Leo');
    const secondDeal = confirmHandoff(state).options.map(option => option.id);
    secondDeal.forEach(id => {
      expect(firstDeal.includes(id)).toBe(false);
    });
  });

  it('can start over after the last round', () => {
    let state = nextRound(acceptGuess(requestGuess(ready(createGame(baseConfig({ totalRounds: 1 }))))));
    expect(state.phase).toBe('GAME_OVER');
    const restarted = resetGame(state);
    expect(restarted.phase).toBe('HANDOFF');
    expect(restarted.currentRound).toBe(1);
    expect(restarted.players.every(player => player.score === 0)).toBe(true);
  });
});
