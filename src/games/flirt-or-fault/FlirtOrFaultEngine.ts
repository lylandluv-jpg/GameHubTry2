import { FLIRT_OR_FAULT_LINES } from './lines';
import {
  FlirtOrFaultConfig,
  FlirtOrFaultGameState,
  FlirtOrFaultLine,
  FlirtOrFaultLogEntry,
  FlirtOrFaultPhase,
  FlirtOrFaultPlayer,
  FlirtOrFaultPublicView,
  FlirtOrFaultStoredConfig
} from './FlirtOrFaultTypes';
import {
  defaultRng,
  linesFor,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  shuffle
} from './FlirtOrFaultUtils';

function assertConfig(config: FlirtOrFaultConfig): {
  stored: FlirtOrFaultStoredConfig;
  rng: () => number;
  catalog: FlirtOrFaultLine[];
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
  if (!Number.isInteger(config.totalRounds) || config.totalRounds < MIN_ROUNDS || config.totalRounds > MAX_ROUNDS) {
    throw new Error(`Rounds must be between ${MIN_ROUNDS} and ${MAX_ROUNDS}`);
  }
  return {
    stored: { players, totalRounds: config.totalRounds },
    rng: config.rng ?? defaultRng,
    catalog: linesFor(config.lines ?? FLIRT_OR_FAULT_LINES)
  };
}

function assertPhase(state: FlirtOrFaultGameState, phase: FlirtOrFaultPhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: FlirtOrFaultGameState, playerId: string): FlirtOrFaultPlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function lineById(catalog: readonly FlirtOrFaultLine[], id: string): FlirtOrFaultLine {
  const line = catalog.find(item => item.id === id);
  if (!line) {
    throw new Error('Line is missing from the deck');
  }
  return line;
}

function drawLine(state: FlirtOrFaultGameState): {
  line: FlirtOrFaultLine;
  deck: string[];
  usedLineIds: string[];
  recycled: boolean;
} {
  let deck = state.deck;
  let usedLineIds = state.usedLineIds;
  let recycled = false;
  if (deck.length === 0) {
    const pool = state.catalog.map(item => item.id);
    const unused = pool.filter(id => !usedLineIds.includes(id));
    if (unused.length === 0) {
      deck = shuffle(pool, state.rng);
      usedLineIds = [];
      recycled = true;
    } else {
      deck = shuffle(unused, state.rng);
    }
  }
  const [next, ...rest] = deck;
  return {
    line: lineById(state.catalog, next),
    deck: rest,
    usedLineIds: [...usedLineIds, next],
    recycled
  };
}

function performerForRound(players: readonly { id: string }[], round: number): string {
  return players[(round - 1) % players.length].id;
}

function beginRound(state: FlirtOrFaultGameState): FlirtOrFaultGameState {
  const draw = drawLine(state);
  return {
    ...state,
    phase: 'PERFORMER_HANDOFF',
    performerId: performerForRound(state.players, state.currentRound),
    line: draw.line,
    targetId: null,
    drank: false,
    deck: draw.deck,
    usedLineIds: draw.usedLineIds,
    recycledDeck: state.recycledDeck || draw.recycled
  };
}

function closeRound(
  state: FlirtOrFaultGameState,
  targetId: string | null,
  drank: boolean
): FlirtOrFaultGameState {
  const performer = playerById(state, state.performerId);
  const target = targetId ? playerById(state, targetId) : null;
  const entry: FlirtOrFaultLogEntry = {
    round: state.currentRound,
    line: state.line.text,
    performerName: performer.name,
    targetName: target?.name ?? null,
    drank,
    sips: drank ? state.line.sips : 0
  };
  const players = state.players.map(player => {
    if (drank && player.id === state.performerId) {
      return { ...player, drinks: player.drinks + state.line.sips };
    }
    return player;
  });
  return {
    ...state,
    players,
    targetId,
    drank,
    phase: 'RESULT',
    log: [...state.log, entry]
  };
}

export function createGame(config: FlirtOrFaultConfig): FlirtOrFaultGameState {
  const checked = assertConfig(config);
  const shell: FlirtOrFaultGameState = {
    players: checked.stored.players.map(player => ({ ...player, drinks: 0 })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'PERFORMER_HANDOFF',
    performerId: '',
    line: checked.catalog[0],
    targetId: null,
    drank: false,
    deck: shuffle(checked.catalog.map(item => item.id), checked.rng),
    usedLineIds: [],
    recycledDeck: false,
    log: [],
    catalog: checked.catalog,
    config: checked.stored,
    rng: checked.rng
  };
  return beginRound(shell);
}

export function confirmHandoff(state: FlirtOrFaultGameState): FlirtOrFaultGameState {
  assertPhase(state, 'PERFORMER_HANDOFF');
  return { ...state, phase: 'DELIVER' };
}

export function deliverTo(state: FlirtOrFaultGameState, targetId: string): FlirtOrFaultGameState {
  assertPhase(state, 'DELIVER');
  if (targetId.trim() === state.performerId) {
    throw new Error('Pick someone else');
  }
  playerById(state, targetId.trim());
  return closeRound(state, targetId.trim(), false);
}

export function optOut(state: FlirtOrFaultGameState): FlirtOrFaultGameState {
  assertPhase(state, 'DELIVER');
  return closeRound(state, null, true);
}

export function advance(state: FlirtOrFaultGameState): FlirtOrFaultGameState {
  assertPhase(state, 'RESULT');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return beginRound({ ...state, currentRound: state.currentRound + 1 });
}

export function resetGame(state: FlirtOrFaultGameState): FlirtOrFaultGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    lines: state.catalog
  });
}

export function publicView(state: FlirtOrFaultGameState): FlirtOrFaultPublicView {
  const performer = state.performerId ? playerById(state, state.performerId) : null;
  const showLine = state.phase !== 'GAME_OVER';
  const target = state.targetId ? playerById(state, state.targetId) : null;
  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    performerName: performer?.name ?? '',
    line: showLine ? state.line.text : null,
    optOutSips: showLine ? state.line.sips : null,
    targetName: state.phase === 'RESULT' || state.phase === 'GAME_OVER' ? target?.name ?? null : null,
    drank: state.phase === 'RESULT' || state.phase === 'GAME_OVER' ? state.drank : null,
    seats: state.players.map(player => ({
      id: player.id,
      name: player.name,
      drinks: player.drinks
    })),
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}