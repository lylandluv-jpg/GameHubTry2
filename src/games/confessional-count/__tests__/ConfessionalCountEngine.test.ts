import {
  beginReveal,
  confirmHandoff,
  createGame,
  finishReveal,
  keepSecret,
  payToReveal,
  publicView,
  resetGame,
  submitAnswer
} from '../ConfessionalCountEngine';
import { ConfessionalCountConfig, ConfessionalCountQuestion } from '../ConfessionalCountTypes';
import { CONFESSIONAL_COUNT_QUESTIONS } from '../questions';
import { REVEAL_PENALTY_SIPS } from '../ConfessionalCountUtils';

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

const questions: ConfessionalCountQuestion[] = [
  { id: 'a', text: 'Have you ever texted an ex after midnight?' },
  { id: 'b', text: 'Have you ever had a crush on someone in this room?' }
];

function baseConfig(overrides: Partial<ConfessionalCountConfig> = {}): ConfessionalCountConfig {
  return {
    players,
    totalRounds: 2,
    questions,
    rng: () => 0.99,
    ...overrides
  };
}

function answerAll(state: ReturnType<typeof createGame>, pattern: boolean[]): ReturnType<typeof createGame> {
  let next = state;
  pattern.forEach(value => {
    next = submitAnswer(confirmHandoff(next), value);
  });
  return next;
}

describe('Confessional Count questions', () => {
  it('ships a spicy yes or no deck', () => {
    expect(CONFESSIONAL_COUNT_QUESTIONS.length).toBeGreaterThan(30);
    expect(new Set(CONFESSIONAL_COUNT_QUESTIONS.map(item => item.id)).size).toBe(CONFESSIONAL_COUNT_QUESTIONS.length);
  });
});

describe('ConfessionalCountEngine', () => {
  it('hides answers until the room sees only the tally', () => {
    const view = publicView(createGame(baseConfig()));
    expect(view.phase).toBe('ANSWER_HANDOFF');
    expect(view.question).toBe('Have you ever texted an ex after midnight?');
    expect(view.yesCount).toBeNull();

    const privateAnswer = publicView(submitAnswer(confirmHandoff(createGame(baseConfig())), true));
    expect(privateAnswer.phase).toBe('ANSWER_HANDOFF');
    expect(privateAnswer.yesCount).toBeNull();
  });

  it('shows only counts after everyone answers', () => {
    const tally = publicView(answerAll(createGame(baseConfig()), [true, false, true]));
    expect(tally.phase).toBe('TALLY');
    expect(tally.yesCount).toBe(2);
    expect(tally.noCount).toBe(1);
    expect(tally.revealedNames).toBeNull();
  });

  it('moves on without revealing names', () => {
    const next = publicView(keepSecret(answerAll(createGame(baseConfig()), [true, true, false])));
    expect(next.phase).toBe('ANSWER_HANDOFF');
    expect(next.currentRound).toBe(2);
    expect(next.log).toBeNull();
    const final = publicView(keepSecret(answerAll(
      keepSecret(answerAll(createGame(baseConfig()), [true, true, false])) as ReturnType<typeof createGame>,
      [false, false, false]
    )));
    expect(final.phase).toBe('GAME_OVER');
    expect(final.log?.[0].revealed).toBe(false);
  });

  it('reveals names after someone pays the penalty', () => {
    const answered = answerAll(createGame(baseConfig({ totalRounds: 1 })), [true, false, true]);
    const opened = publicView(payToReveal(beginReveal(answered), 'p2'));
    expect(opened.revealedNames?.find(row => row.name === 'Ava')?.yes).toBe(true);
    expect(opened.revealedNames?.find(row => row.name === 'Leo')?.yes).toBe(false);
    const revealed = publicView(finishReveal(payToReveal(beginReveal(answered), 'p2')));
    expect(revealed.phase).toBe('GAME_OVER');
    expect(revealed.tally.find(row => row.name === 'Leo')?.penaltyDrinks).toBe(REVEAL_PENALTY_SIPS);
    expect(revealed.log?.[0].payerName).toBe('Leo');
  });

  it('rejects broken setup and out-of-turn actions', () => {
    expect(() => createGame(baseConfig({ players: players.slice(0, 2) }))).toThrow();
    const answered = answerAll(createGame(baseConfig()), [true, true, true]);
    expect(() => keepSecret(createGame(baseConfig()))).toThrow();
    expect(() => beginReveal(confirmHandoff(createGame(baseConfig())))).toThrow();
    expect(() => payToReveal(createGame(baseConfig()), 'p1')).toThrow();
    const oneRound = answerAll(createGame(baseConfig({ totalRounds: 1 })), [true, false, true]);
    expect(publicView(finishReveal(payToReveal(beginReveal(oneRound), 'p1'))).phase).toBe('GAME_OVER');
    expect(publicView(resetGame(answered)).tally.every(row => row.penaltyDrinks === 0)).toBe(true);
  });
});