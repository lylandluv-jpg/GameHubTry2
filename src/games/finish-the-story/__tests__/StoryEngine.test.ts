import {
  confirmHandoff,
  createGame,
  publicView,
  submitSentence
} from '../StoryEngine';
import { StoryConfig } from '../StoryTypes';
import { STORY_SEEDS } from '../seeds';
import { isSingleSentence, prepareSentence } from '../StoryUtils';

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

const seeds = [
  { id: 's1', text: 'The door opened by itself.' },
  { id: 's2', text: 'A key washed up with the tide.' }
];

function baseConfig(overrides: Partial<StoryConfig> = {}): StoryConfig {
  return {
    players,
    laps: 1,
    seeds,
    rng: () => 0.99,
    ...overrides
  };
}

describe('Finish the Story openings', () => {
  it('ships a single sentence for every opening', () => {
    expect(STORY_SEEDS.length).toBeGreaterThan(15);
    expect(new Set(STORY_SEEDS.map(seed => seed.id)).size).toBe(STORY_SEEDS.length);
    expect(new Set(STORY_SEEDS.map(seed => seed.text)).size).toBe(STORY_SEEDS.length);
    STORY_SEEDS.forEach(seed => {
      expect(isSingleSentence(seed.text)).toBe(true);
    });
  });
});

describe('Story sentences', () => {
  it('keeps one sentence and adds a period when it is missing', () => {
    expect(prepareSentence('  the lights went out  ')).toBe('the lights went out.');
    expect(prepareSentence('Wait... really?')).toBe('Wait... really?');
    expect(() => prepareSentence('We left. Then we ran.')).toThrow();
    expect(() => prepareSentence('   ')).toThrow();
  });
});

describe('StoryEngine', () => {
  it('needs at least two writers', () => {
    expect(() => createGame(baseConfig({ players: players.slice(0, 1) }))).toThrow();
    expect(() => createGame(baseConfig({ laps: 0 }))).toThrow();
    expect(() => createGame(baseConfig({
      players: [...players, { id: 'p2', name: 'Kai' }]
    }))).toThrow();
  });

  it('asks each player for one sentence, then reads the whole story', () => {
    let state = createGame(baseConfig());
    expect(publicView(state).phase).toBe('HANDOFF');
    expect(publicView(state).activePlayer?.name).toBe('Ava');
    expect(publicView(state).story).toBe('The door opened by itself.');

    state = submitSentence(confirmHandoff(state), 'Ava stepped through');
    expect(state.phase).toBe('HANDOFF');
    expect(publicView(state).activePlayer?.name).toBe('Leo');
    expect(state.lines[1]).toEqual({
      playerId: 'p1',
      author: 'Ava',
      text: 'Ava stepped through.'
    });

    state = submitSentence(confirmHandoff(state), 'The hallway smelled like rain.');
    state = submitSentence(confirmHandoff(state), 'Nobody followed.');
    expect(state.phase).toBe('READ');
    const view = publicView(state);
    expect(view.activePlayer).toBeNull();
    expect(view.story).toBe(
      'The door opened by itself. Ava stepped through. The hallway smelled like rain. Nobody followed.'
    );
    expect(view.lines.map(line => line.author)).toEqual(['Opening', 'Ava', 'Leo', 'Noor']);
  });

  it('goes around the table again when there is a second lap', () => {
    let state = createGame(baseConfig({ laps: 2 }));
    expect(state.totalTurns).toBe(6);
    const authors: string[] = [];
    for (let turn = 0; turn < 6; turn += 1) {
      authors.push(publicView(state).activePlayer?.name ?? '');
      state = submitSentence(confirmHandoff(state), `Sentence ${turn}`);
    }
    expect(authors).toEqual(['Ava', 'Leo', 'Noor', 'Ava', 'Leo', 'Noor']);
    expect(state.phase).toBe('READ');
    expect(publicView(state).story).toContain('Sentence 5.');
  });
});
