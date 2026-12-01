import { STORY_SEEDS } from './seeds';
import {
  StoryConfig,
  StoryGameState,
  StoryPhase,
  StoryPlayer,
  StoryPublicView,
  StorySeed,
  StoryStoredConfig
} from './StoryTypes';
import {
  defaultRng,
  MAX_LAPS,
  MAX_PLAYERS,
  MIN_LAPS,
  MIN_PLAYERS,
  prepareSentence,
  seedsFor,
  shuffle,
  storyText
} from './StoryUtils';

function assertConfig(config: StoryConfig): {
  stored: StoryStoredConfig;
  rng: () => number;
  catalog: StorySeed[];
} {
  if (!config.players || config.players.length < MIN_PLAYERS) {
    throw new Error(`At least ${MIN_PLAYERS} players are required`);
  }
  if (config.players.length > MAX_PLAYERS) {
    throw new Error(`At most ${MAX_PLAYERS} players`);
  }

  const players = config.players.map(player => ({
    id: player.id.trim(),
    name: player.name.trim()
  }));
  if (players.some(player => player.id.length === 0 || player.name.length === 0)) {
    throw new Error('Every player needs an id and a name');
  }
  if (new Set(players.map(player => player.id)).size !== players.length) {
    throw new Error('Player ids must be unique');
  }
  if (new Set(players.map(player => player.name.toLowerCase())).size !== players.length) {
    throw new Error('Player names must be unique');
  }
  if (!Number.isInteger(config.laps) || config.laps < MIN_LAPS || config.laps > MAX_LAPS) {
    throw new Error(`Laps must be between ${MIN_LAPS} and ${MAX_LAPS}`);
  }

  const catalog = seedsFor(config.seeds ?? STORY_SEEDS);
  if (catalog.length === 0) {
    throw new Error('No story openings are available');
  }

  return {
    stored: { players, laps: config.laps },
    rng: config.rng ?? defaultRng,
    catalog
  };
}

function assertPhase(state: StoryGameState, phase: StoryPhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function seedById(catalog: readonly StorySeed[], id: string): StorySeed {
  const seed = catalog.find(item => item.id === id);
  if (!seed) {
    throw new Error('Story opening is missing from the deck');
  }
  return seed;
}

function drawSeed(catalog: readonly StorySeed[], deck: string[], usedSeedIds: string[], rng: () => number): {
  seed: StorySeed;
  deck: string[];
  usedSeedIds: string[];
} {
  let nextDeck = deck;
  let used = usedSeedIds;
  if (nextDeck.length === 0) {
    const pool = catalog.map(seed => seed.id);
    const unused = pool.filter(id => !used.includes(id));
    if (unused.length === 0) {
      nextDeck = shuffle(pool, rng);
      used = [];
    } else {
      nextDeck = shuffle(unused, rng);
    }
  }
  const [next, ...rest] = nextDeck;
  return {
    seed: seedById(catalog, next),
    deck: rest,
    usedSeedIds: [...used, next]
  };
}

function writer(state: StoryGameState): StoryPlayer | null {
  if (state.phase === 'READ') {
    return null;
  }
  return state.players[state.turnIndex % state.players.length];
}

export function createGame(config: StoryConfig): StoryGameState {
  const checked = assertConfig(config);
  const opening = drawSeed(
    checked.catalog,
    shuffle(checked.catalog.map(seed => seed.id), checked.rng),
    [],
    checked.rng
  );
  return {
    players: checked.stored.players,
    lines: [{ playerId: null, author: 'Opening', text: opening.seed.text }],
    turnIndex: 0,
    totalTurns: checked.stored.players.length * checked.stored.laps,
    phase: 'HANDOFF',
    seed: opening.seed,
    deck: opening.deck,
    usedSeedIds: opening.usedSeedIds,
    catalog: checked.catalog,
    config: checked.stored,
    rng: checked.rng
  };
}

export function confirmHandoff(state: StoryGameState): StoryGameState {
  assertPhase(state, 'HANDOFF');
  return { ...state, phase: 'WRITE' };
}

export function submitSentence(state: StoryGameState, raw: string): StoryGameState {
  assertPhase(state, 'WRITE');
  const player = writer(state);
  if (!player) {
    throw new Error('The story is already finished');
  }
  const lines = [
    ...state.lines,
    { playerId: player.id, author: player.name, text: prepareSentence(raw) }
  ];
  const turnIndex = state.turnIndex + 1;
  if (turnIndex >= state.totalTurns) {
    return { ...state, lines, turnIndex, phase: 'READ' };
  }
  return { ...state, lines, turnIndex, phase: 'HANDOFF' };
}

export function resetGame(state: StoryGameState): StoryGameState {
  return createGame({
    players: state.config.players,
    laps: state.config.laps,
    rng: state.rng,
    seeds: state.catalog
  });
}

export function publicView(state: StoryGameState): StoryPublicView {
  const active = writer(state);
  return {
    phase: state.phase,
    activePlayer: active ? { id: active.id, name: active.name } : null,
    turnNumber: Math.min(state.turnIndex + 1, state.totalTurns),
    totalTurns: state.totalTurns,
    laps: state.config.laps,
    lines: state.lines,
    story: storyText(state.lines)
  };
}
