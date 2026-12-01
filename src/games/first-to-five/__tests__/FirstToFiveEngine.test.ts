import {
  accept,
  advance,
  buzz,
  createGame,
  publicView,
  reject,
  resetGame,
  skipTopic
} from '../FirstToFiveEngine';
import { FirstToFiveConfig, FirstToFiveTopic } from '../FirstToFiveTypes';
import { FIRST_TO_FIVE_TOPICS } from '../topics';
import { TARGET_COUNT } from '../FirstToFiveUtils';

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

const topics: FirstToFiveTopic[] = [
  { id: 'pizza', text: 'pizza toppings' },
  { id: 'songs', text: 'songs from the 90s' },
  { id: 'dogs', text: 'dog breeds' }
];

function baseConfig(overrides: Partial<FirstToFiveConfig> = {}): FirstToFiveConfig {
  return {
    players,
    totalRounds: 2,
    topics,
    rng: () => 0.99,
    ...overrides
  };
}

describe('First to Five topics', () => {
  it('ships a party deck that asks for five names', () => {
    expect(TARGET_COUNT).toBe(5);
    expect(FIRST_TO_FIVE_TOPICS.length).toBeGreaterThan(30);
    expect(new Set(FIRST_TO_FIVE_TOPICS.map(topic => topic.id)).size).toBe(FIRST_TO_FIVE_TOPICS.length);
    expect(FIRST_TO_FIVE_TOPICS.map(topic => topic.text)).toContain('pizza toppings');
    expect(FIRST_TO_FIVE_TOPICS.map(topic => topic.text)).toContain('songs from the 90s');
  });
});

describe('FirstToFiveEngine', () => {
  it('opens on a shared topic and rejects a broken setup', () => {
    const view = publicView(createGame(baseConfig()));
    expect(view.phase).toBe('RACE');
    expect(view.target).toBe(5);
    expect(view.topic).toBe('pizza toppings');
    expect(view.claimantName).toBeNull();
    expect(view.buzzers).toHaveLength(3);
    expect(() => createGame(baseConfig({ players: players.slice(0, 1) }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 0 }))).toThrow();
    expect(() => createGame(baseConfig({
      players: [...players, { id: 'p1', name: 'Kai' }]
    }))).toThrow();
    expect(() => createGame(baseConfig({ topics: [] }))).toThrow();
  });

  it('scores the first player the room accepts', () => {
    const racing = createGame(baseConfig());
    const claimed = publicView(buzz(racing, 'p2'));
    expect(claimed.phase).toBe('CONFIRM');
    expect(claimed.claimantName).toBe('Leo');
    expect(claimed.topic).toBe('pizza toppings');

    const scored = publicView(accept(buzz(racing, 'p2')));
    expect(scored.phase).toBe('ROUND_RESULT');
    expect(scored.outcome).toBe('scored');
    expect(scored.scorerName).toBe('Leo');
    expect(scored.standings.find(row => row.name === 'Leo')?.score).toBe(1);
    expect(scored.standings.find(row => row.name === 'Ava')?.score).toBe(0);
  });

  it('locks out a rejected player and lets someone else finish', () => {
    const racing = createGame(baseConfig());
    const stillOpen = publicView(reject(buzz(racing, 'p1')));
    expect(stillOpen.phase).toBe('RACE');
    expect(stillOpen.buzzers.find(buzzer => buzzer.name === 'Ava')?.locked).toBe(true);
    expect(stillOpen.claimantName).toBeNull();
    expect(() => buzz(reject(buzz(racing, 'p1')), 'p1')).toThrow();

    const scored = publicView(accept(buzz(reject(buzz(racing, 'p1')), 'p3')));
    expect(scored.scorerName).toBe('Noor');
    expect(scored.standings.find(row => row.name === 'Ava')?.score).toBe(0);
  });

  it('washes the round when every player is rejected', () => {
    let state = createGame(baseConfig());
    state = reject(buzz(state, 'p1'));
    state = reject(buzz(state, 'p2'));
    const washed = publicView(reject(buzz(state, 'p3')));
    expect(washed.phase).toBe('ROUND_RESULT');
    expect(washed.outcome).toBe('wash');
    expect(washed.scorerName).toBeNull();
    expect(washed.standings.every(row => row.score === 0)).toBe(true);
  });

  it('skips a topic without awarding a point', () => {
    const skipped = publicView(skipTopic(createGame(baseConfig())));
    expect(skipped.outcome).toBe('skipped');
    expect(skipped.scorerName).toBeNull();
    expect(skipped.standings.every(row => row.score === 0)).toBe(true);
  });

  it('advances topics and crowns the high score', () => {
    let state = accept(buzz(createGame(baseConfig()), 'p2'));
    state = accept(buzz(advance(state), 'p2'));
    const final = publicView(advance(state));
    expect(final.phase).toBe('GAME_OVER');
    expect(final.winners).toEqual(['Leo']);
    expect(final.topic).toBeNull();
    expect(final.log).toHaveLength(2);
    expect(final.log?.[0].topic).toBe('pizza toppings');
    expect(final.log?.[1].topic).toBe('songs from the 90s');
    expect(final.log?.[1].scorerName).toBe('Leo');
    expect(publicView(resetGame(state)).phase).toBe('RACE');
    expect(publicView(resetGame(state)).standings.every(row => row.score === 0)).toBe(true);
  });

  it('refuses actions that are out of turn', () => {
    const racing = createGame(baseConfig());
    expect(() => accept(racing)).toThrow();
    expect(() => advance(racing)).toThrow();
    expect(() => skipTopic(buzz(racing, 'p1'))).toThrow();
    expect(() => buzz(racing, 'missing')).toThrow();
  });
});
