import { FIRST_TO_FIVE_TOPICS } from './topics';
import {
  FirstToFiveConfig,
  FirstToFiveGameState,
  FirstToFiveLogEntry,
  FirstToFiveOutcome,
  FirstToFivePhase,
  FirstToFivePlayer,
  FirstToFivePublicView,
  FirstToFiveStanding,
  FirstToFiveStoredConfig,
  FirstToFiveTopic
} from './FirstToFiveTypes';
import {
  defaultRng,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  shuffle,
  TARGET_COUNT,
  topicsFor
} from './FirstToFiveUtils';

const TOPIC_VISIBLE = new Set<FirstToFivePhase>(['RACE', 'CONFIRM', 'ROUND_RESULT']);

function assertConfig(config: FirstToFiveConfig): {
  stored: FirstToFiveStoredConfig;
  rng: () => number;
  catalog: FirstToFiveTopic[];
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
  if (!Number.isInteger(config.totalRounds) || config.totalRounds < MIN_ROUNDS || config.totalRounds > MAX_ROUNDS) {
    throw new Error(`Rounds must be between ${MIN_ROUNDS} and ${MAX_ROUNDS}`);
  }

  return {
    stored: { players, totalRounds: config.totalRounds },
    rng: config.rng ?? defaultRng,
    catalog: topicsFor(config.topics ?? FIRST_TO_FIVE_TOPICS)
  };
}

function assertPhase(state: FirstToFiveGameState, phase: FirstToFivePhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: FirstToFiveGameState, playerId: string): FirstToFivePlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function topicById(catalog: readonly FirstToFiveTopic[], id: string): FirstToFiveTopic {
  const topic = catalog.find(item => item.id === id);
  if (!topic) {
    throw new Error('Topic is missing from the deck');
  }
  return topic;
}

function drawTopic(state: FirstToFiveGameState): {
  topic: FirstToFiveTopic;
  deck: string[];
  usedTopicIds: string[];
  recycled: boolean;
} {
  let deck = state.deck;
  let usedTopicIds = state.usedTopicIds;
  let recycled = false;
  if (deck.length === 0) {
    const pool = state.catalog.map(topic => topic.id);
    const unused = pool.filter(id => !usedTopicIds.includes(id));
    if (unused.length === 0) {
      deck = shuffle(pool, state.rng);
      usedTopicIds = [];
      recycled = true;
    } else {
      deck = shuffle(unused, state.rng);
    }
  }
  const [next, ...rest] = deck;
  return {
    topic: topicById(state.catalog, next),
    deck: rest,
    usedTopicIds: [...usedTopicIds, next],
    recycled
  };
}

function beginRound(state: FirstToFiveGameState): FirstToFiveGameState {
  const draw = drawTopic(state);
  return {
    ...state,
    phase: 'RACE',
    topic: draw.topic,
    claimantId: null,
    lockedOutIds: [],
    outcome: null,
    scorerId: null,
    deck: draw.deck,
    usedTopicIds: draw.usedTopicIds,
    recycledDeck: state.recycledDeck || draw.recycled
  };
}

function standings(players: readonly FirstToFivePlayer[]): FirstToFiveStanding[] {
  return [...players]
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name))
    .map(player => ({ name: player.name, score: player.score }));
}

function closeRound(
  state: FirstToFiveGameState,
  outcome: FirstToFiveOutcome,
  scorerId: string | null
): FirstToFiveGameState {
  const entry: FirstToFiveLogEntry = {
    round: state.currentRound,
    topic: state.topic.text,
    outcome,
    scorerName: scorerId ? playerById(state, scorerId).name : null
  };
  return {
    ...state,
    phase: 'ROUND_RESULT',
    outcome,
    scorerId,
    claimantId: scorerId,
    players: state.players.map(player => (
      player.id === scorerId ? { ...player, score: player.score + 1 } : player
    )),
    log: [...state.log, entry]
  };
}

export function createGame(config: FirstToFiveConfig): FirstToFiveGameState {
  const checked = assertConfig(config);
  const shell: FirstToFiveGameState = {
    players: checked.stored.players.map(player => ({ ...player, score: 0 })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'RACE',
    topic: checked.catalog[0],
    claimantId: null,
    lockedOutIds: [],
    outcome: null,
    scorerId: null,
    deck: shuffle(checked.catalog.map(topic => topic.id), checked.rng),
    usedTopicIds: [],
    recycledDeck: false,
    log: [],
    catalog: checked.catalog,
    config: checked.stored,
    rng: checked.rng
  };
  return beginRound(shell);
}

export function buzz(state: FirstToFiveGameState, playerId: string): FirstToFiveGameState {
  assertPhase(state, 'RACE');
  const player = playerById(state, playerId.trim());
  if (state.lockedOutIds.includes(player.id)) {
    throw new Error(`${player.name} is out of this round`);
  }
  return {
    ...state,
    phase: 'CONFIRM',
    claimantId: player.id
  };
}

export function accept(state: FirstToFiveGameState): FirstToFiveGameState {
  assertPhase(state, 'CONFIRM');
  if (!state.claimantId) {
    throw new Error('Nobody has claimed this topic');
  }
  return closeRound(state, 'scored', state.claimantId);
}

export function reject(state: FirstToFiveGameState): FirstToFiveGameState {
  assertPhase(state, 'CONFIRM');
  if (!state.claimantId) {
    throw new Error('Nobody has claimed this topic');
  }
  const lockedOutIds = [...state.lockedOutIds, state.claimantId];
  if (lockedOutIds.length >= state.players.length) {
    return closeRound({ ...state, lockedOutIds, claimantId: null }, 'wash', null);
  }
  return {
    ...state,
    phase: 'RACE',
    claimantId: null,
    lockedOutIds
  };
}

export function skipTopic(state: FirstToFiveGameState): FirstToFiveGameState {
  assertPhase(state, 'RACE');
  return closeRound(state, 'skipped', null);
}

export function advance(state: FirstToFiveGameState): FirstToFiveGameState {
  assertPhase(state, 'ROUND_RESULT');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return beginRound({ ...state, currentRound: state.currentRound + 1 });
}

export function resetGame(state: FirstToFiveGameState): FirstToFiveGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    topics: state.catalog
  });
}

export function publicView(state: FirstToFiveGameState): FirstToFivePublicView {
  const ranked = standings(state.players);
  const top = ranked[0]?.score ?? 0;
  const claimant = state.claimantId ? playerById(state, state.claimantId) : null;
  const showTopic = TOPIC_VISIBLE.has(state.phase);

  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    target: TARGET_COUNT,
    topic: showTopic ? state.topic.text : null,
    claimantName: state.phase === 'CONFIRM' && claimant ? claimant.name : null,
    buzzers: state.players.map(player => ({
      id: player.id,
      name: player.name,
      score: player.score,
      locked: state.lockedOutIds.includes(player.id)
    })),
    outcome: state.phase === 'ROUND_RESULT' || state.phase === 'GAME_OVER' ? state.outcome : null,
    scorerName: state.phase === 'ROUND_RESULT' && state.scorerId
      ? playerById(state, state.scorerId).name
      : null,
    standings: ranked,
    winners: state.phase === 'GAME_OVER'
      ? ranked.filter(player => player.score === top && top > 0).map(player => player.name)
      : [],
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}
