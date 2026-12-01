import {
  createGame,
  passPenalty,
  pointAt,
  publicView,
  resetGame,
  takePenalty,
  undoPoint
} from '../MostLikelyToDrinkEngine';
import { MostLikelyToDrinkConfig, MostLikelyToDrinkPrompt } from '../MostLikelyToDrinkTypes';
import { MOST_LIKELY_TO_DRINK_PROMPTS } from '../prompts';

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

const prompts: MostLikelyToDrinkPrompt[] = [
  { id: 'toast', text: 'start a toast and roast someone instead', sips: 2 },
  { id: 'aux', text: 'steal the aux and play only their songs', sips: 1 },
  { id: 'kitchen', text: 'be found in the kitchen at the end of the night', sips: 1 }
];

function baseConfig(overrides: Partial<MostLikelyToDrinkConfig> = {}): MostLikelyToDrinkConfig {
  return {
    players,
    totalRounds: 2,
    prompts,
    rng: () => 0.99,
    ...overrides
  };
}

describe('Most Likely to Drink prompts', () => {
  it('ships situations with a one-sip or two-sip penalty', () => {
    expect(MOST_LIKELY_TO_DRINK_PROMPTS.length).toBeGreaterThan(30);
    expect(new Set(MOST_LIKELY_TO_DRINK_PROMPTS.map(prompt => prompt.id)).size).toBe(MOST_LIKELY_TO_DRINK_PROMPTS.length);
    MOST_LIKELY_TO_DRINK_PROMPTS.forEach(prompt => {
      expect(prompt.sips === 1 || prompt.sips === 2).toBe(true);
      expect(prompt.text.toLowerCase().includes('most likely')).toBe(false);
    });
  });
});

describe('MostLikelyToDrinkEngine', () => {
  it('opens on a situation and rejects a room that is too small', () => {
    const view = publicView(createGame(baseConfig()));
    expect(view.phase).toBe('POINT');
    expect(view.prompt).toBe('start a toast and roast someone instead');
    expect(view.sips).toBe(2);
    expect(view.penaltyLabel).toBe('2 sips');
    expect(view.chosenName).toBeNull();
    expect(view.seats).toHaveLength(3);
    expect(() => createGame(baseConfig({ players: players.slice(0, 2) }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 0 }))).toThrow();
    expect(() => createGame(baseConfig({
      prompts: [{ id: 'bad', text: 'finish the bottle', sips: 5 }]
    }))).toThrow();
  });

  it('names the pointed player before anyone drinks', () => {
    const pointed = publicView(pointAt(createGame(baseConfig()), 'p2'));
    expect(pointed.phase).toBe('PENALTY');
    expect(pointed.chosenName).toBe('Leo');
    expect(pointed.prompt).toBe('start a toast and roast someone instead');
    expect(pointed.seats.every(seat => seat.drinks === 0)).toBe(true);
    expect(publicView(undoPoint(pointAt(createGame(baseConfig()), 'p2'))).phase).toBe('POINT');
    expect(publicView(undoPoint(pointAt(createGame(baseConfig()), 'p2'))).chosenName).toBeNull();
  });

  it('adds the card penalty only when the player takes it', () => {
    const drinking = createGame(baseConfig({
      totalRounds: 1,
      prompts: [{ id: 'toast', text: 'start a toast and roast someone instead', sips: 2 }]
    }));
    const next = publicView(takePenalty(pointAt(drinking, 'p1')));
    expect(next.phase).toBe('GAME_OVER');
    expect(next.tally.find(seat => seat.name === 'Ava')?.drinks).toBe(2);
    expect(next.spotlight).toEqual(['Ava']);
    expect(next.log?.[0].taken).toBe(true);
    expect(next.log?.[0].sips).toBe(2);
  });

  it('lets a player pass without adding a drink', () => {
    const passed = publicView(passPenalty(pointAt(createGame(baseConfig({ totalRounds: 1 })), 'p3')));
    expect(passed.phase).toBe('GAME_OVER');
    expect(passed.spotlight).toEqual([]);
    expect(passed.tally.every(seat => seat.drinks === 0)).toBe(true);
    expect(passed.log?.[0].playerName).toBe('Noor');
    expect(passed.log?.[0].taken).toBe(false);
  });

  it('moves to the next situation and can start over', () => {
    let state = takePenalty(pointAt(createGame(baseConfig()), 'p2'));
    const racing = publicView(state);
    expect(racing.phase).toBe('POINT');
    expect(racing.currentRound).toBe(2);
    expect(racing.prompt).toBe('steal the aux and play only their songs');
    expect(racing.tally.find(seat => seat.name === 'Leo')?.drinks).toBe(2);

    const final = publicView(takePenalty(pointAt(state, 'p2')));
    expect(final.phase).toBe('GAME_OVER');
    expect(final.spotlight).toEqual(['Leo']);
    expect(final.prompt).toBeNull();
    expect(final.log).toHaveLength(2);
    expect(publicView(resetGame(state)).phase).toBe('POINT');
    expect(publicView(resetGame(state)).tally.every(seat => seat.drinks === 0)).toBe(true);
  });

  it('refuses a point before the room has chosen, and a choice that is not in the game', () => {
    const pointing = createGame(baseConfig());
    expect(() => takePenalty(pointing)).toThrow();
    expect(() => passPenalty(pointing)).toThrow();
    expect(() => undoPoint(pointing)).toThrow();
    expect(() => pointAt(pointing, 'missing')).toThrow();
    expect(() => pointAt(pointAt(pointing, 'p1'), 'p2')).toThrow();
  });
});
