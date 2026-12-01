import {
  buildSummary,
  choose,
  confirmPass,
  createGame,
  nextRound,
  publicView
} from '../ShowdownEngine';
import { SHOWDOWN_SCENARIOS } from '../scenarios';
import { ShowdownConfig, ShowdownGameState } from '../ShowdownTypes';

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

const sample = SHOWDOWN_SCENARIOS.slice(0, 3);

function config(overrides: Partial<ShowdownConfig> = {}): ShowdownConfig {
  return {
    partnerA: 'Ava',
    partnerB: 'Leo',
    totalRounds: 2,
    scenarios: sample,
    rng: () => 0,
    ...overrides
  };
}

function playRound(state: ShowdownGameState, aLanguage: string, bLanguage: string): ShowdownGameState {
  const pickingA = confirmPass(state);
  const optionA = pickingA.scenario?.options.find(option => option.language === aLanguage);
  const optionB = pickingA.scenario?.options.find(option => option.language === bLanguage);
  if (!optionA || !optionB) {
    throw new Error('missing option');
  }
  const afterA = choose(pickingA, optionA.id);
  return choose(confirmPass(afterA), optionB.id);
}

describe('Showdown scenarios', () => {
  it('gives every scene one option for each love language', () => {
    expect(SHOWDOWN_SCENARIOS.length).toBeGreaterThan(10);
    expect(new Set(SHOWDOWN_SCENARIOS.map(scene => scene.id)).size).toBe(SHOWDOWN_SCENARIOS.length);
    SHOWDOWN_SCENARIOS.forEach(scene => {
      expect(scene.options.map(option => option.language)).toEqual(['words', 'time', 'gifts', 'service', 'touch']);
      expect(new Set(scene.options.map(option => option.text)).size).toBe(5);
    });
  });
});

describe('ShowdownEngine', () => {
  it('hides the first choice until both partners have picked', () => {
    const state = createGame(config());
    expect(state.phase).toBe('PASS_A');
    const picking = confirmPass(state);
    const option = picking.scenario?.options[0];
    if (!option) {
      throw new Error('missing option');
    }
    const hidden = choose(picking, option.id);
    expect(hidden.phase).toBe('PASS_B');
    expect(publicView(hidden).partnerAChoice).toBeNull();
    expect(publicView(hidden).options).toEqual([]);
    expect(publicView(confirmPass(hidden)).options.length).toBe(5);
  });

  it('marks a match only when both partners want the same thing', () => {
    const matched = playRound(createGame(config()), 'time', 'time');
    expect(matched.phase).toBe('COMPARE');
    expect(publicView(matched).matched).toBe(true);
    expect(publicView(matched).partnerAChoice?.language).toBe('time');
    expect(publicView(matched).partnerBChoice?.text).toBe(publicView(matched).partnerAChoice?.text);

    const split = playRound(createGame(config()), 'words', 'service');
    expect(publicView(split).matched).toBe(false);
  });

  it('rejects a choice that is not on the card and identical names', () => {
    const picking = confirmPass(createGame(config()));
    expect(() => choose(picking, 'nope')).toThrow();
    expect(() => createGame(config({ partnerB: 'ava' }))).toThrow();
  });

  it('tallies each partner and ends after the last scenario', () => {
    let state = playRound(createGame(config()), 'touch', 'touch');
    state = playRound(nextRound(state), 'gifts', 'time');
    const summary = nextRound(state);
    expect(summary.phase).toBe('SUMMARY');
    const view = publicView(summary);
    expect(view.summary?.matches).toBe(1);
    expect(view.summary?.rounds).toBe(2);
    expect(view.summary?.topA).toEqual(['gifts', 'touch']);
    expect(view.summary?.topB).toEqual(['time', 'touch']);
    const built = buildSummary(summary);
    expect(built.matches).toBe(1);
  });
});
