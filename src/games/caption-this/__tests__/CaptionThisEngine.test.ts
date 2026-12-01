import {
  beginWriting,
  castVote,
  confirmHandoff,
  createGame,
  lockPhoto,
  nextRound,
  publicView,
  startVoting,
  submitCaption
} from '../CaptionThisEngine';
import { CAPTION_SCENES } from '../scenes';
import { CaptionThisConfig, CaptionThisGameState } from '../CaptionThisTypes';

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

const sampleScenes = [
  { id: 'a', emojis: '🐱🎹', setting: 'Cat at a piano', source: 'emoji' as const },
  { id: 'b', emojis: '🐸☔', setting: 'Frog in the rain', source: 'emoji' as const }
];

function baseConfig(overrides: Partial<CaptionThisConfig> = {}): CaptionThisConfig {
  return {
    players,
    totalRounds: 2,
    source: 'emoji',
    scenes: sampleScenes,
    rng: () => 0,
    ...overrides
  };
}

function writeAll(state: CaptionThisGameState, texts: string[]): CaptionThisGameState {
  let next = state.source === 'photo' ? lockPhoto(state, 'the dog') : beginWriting(state);
  texts.forEach(text => {
    next = submitCaption(confirmHandoff(next), text);
  });
  return next;
}

function voteFor(state: CaptionThisGameState, pick: (voterId: string, entries: CaptionThisGameState['entries']) => string): CaptionThisGameState {
  let next = startVoting(state);
  state.players.forEach(() => {
    next = confirmHandoff(next);
    const voterId = next.players[next.voterIndex].id;
    next = castVote(next, pick(voterId, next.entries));
  });
  return next;
}

describe('Caption scenes', () => {
  it('ships a unique emoji deck', () => {
    expect(CAPTION_SCENES.length).toBeGreaterThan(30);
    expect(new Set(CAPTION_SCENES.map(scene => scene.id)).size).toBe(CAPTION_SCENES.length);
    expect(new Set(CAPTION_SCENES.map(scene => scene.emojis)).size).toBe(CAPTION_SCENES.length);
    CAPTION_SCENES.forEach(scene => {
      expect(scene.setting.length).toBeGreaterThan(8);
      expect(scene.source).toBe('emoji');
    });
  });
});

describe('CaptionThisEngine', () => {
  it('opens on an emoji scene and keeps captions hidden until the read', () => {
    const state = createGame(baseConfig());
    expect(state.phase).toBe('SCENE');
    expect(state.scene.emojis.length).toBeGreaterThan(0);
    const writing = confirmHandoff(beginWriting(state));
    expect(publicView(writing).captions).toEqual([]);
    expect(publicView(submitCaption(writing, 'Encore')).captions).toEqual([]);
  });

  it('rejects a blank caption and a vote for your own line', () => {
    const written = writeAll(createGame(baseConfig()), ['One', 'Two', 'Three']);
    expect(written.phase).toBe('READ');
    expect(publicView(written).captions.map(caption => caption.authorName)).toEqual([null, null, null]);
    const voting = confirmHandoff(startVoting(written));
    const own = voting.entries.find(entry => entry.playerId === voting.players[voting.voterIndex].id);
    if (!own) {
      throw new Error('missing own caption');
    }
    expect(() => castVote(voting, own.id)).toThrow();
    expect(() => submitCaption(voting, '   ')).toThrow();
  });

  it('gives a point for every vote and reveals the author after the ballot', () => {
    const written = writeAll(createGame(baseConfig()), ['One', 'Two', 'Three']);
    const result = voteFor(written, (voterId, entries) => {
      const favorite = entries.find(entry => entry.playerId === 'p2' && entry.playerId !== voterId);
      const fallback = entries.find(entry => entry.playerId !== voterId);
      return (favorite ?? fallback).id;
    });
    expect(result.phase).toBe('RESULT');
    const leo = result.players.find(player => player.id === 'p2');
    expect(leo?.score).toBe(2);
    const revealed = publicView(result).captions.find(caption => caption.authorName === 'Leo');
    expect(revealed?.votes).toBe(2);
    expect(revealed?.text).toBe('Two');
  });

  it('starts a photo round without an emoji scene and keeps the note', () => {
    const state = createGame(baseConfig({ source: 'photo' }));
    expect(state.scene.setting).toBe('');
    expect(() => beginWriting(state)).toThrow();
    const locked = lockPhoto(state, '  Sam at the beach  ');
    expect(locked.phase).toBe('WRITE_HANDOFF');
    expect(locked.scene.setting).toBe('Sam at the beach');
    expect(locked.scene.emojis).toBe('📷');
  });

  it('deals a fresh scene on the next round and ends after the last one', () => {
    const first = voteFor(writeAll(createGame(baseConfig()), ['One', 'Two', 'Three']), (voterId, entries) => {
      const choice = entries.find(entry => entry.playerId !== voterId);
      if (!choice) {
        throw new Error('missing choice');
      }
      return choice.id;
    });
    const firstId = first.scene.id;
    const second = nextRound(first);
    expect(second.currentRound).toBe(2);
    expect(second.phase).toBe('SCENE');
    expect(second.scene.id === firstId).toBe(false);
    const finished = nextRound(voteFor(writeAll(second, ['A', 'B', 'C']), (voterId, entries) => {
      const choice = entries.find(entry => entry.playerId !== voterId);
      if (!choice) {
        throw new Error('missing choice');
      }
      return choice.id;
    }));
    expect(finished.phase).toBe('GAME_OVER');
  });
});
