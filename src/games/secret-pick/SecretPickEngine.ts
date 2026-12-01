import { SECRET_PROMPTS } from './prompts';
import {
  SecretEdge,
  SecretLogEntry,
  SecretMutual,
  SecretPickConfig,
  SecretPickGameState,
  SecretPickPhase,
  SecretPickPublicView,
  SecretPickStoredConfig,
  SecretPlayer,
  SecretPrompt
} from './SecretPickTypes';
import {
  defaultRng,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  promptsFor,
  shuffle
} from './SecretPickUtils';

function assertConfig(config: SecretPickConfig): {
  stored: SecretPickStoredConfig;
  rng: () => number;
  catalog: SecretPrompt[];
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
    catalog: promptsFor(config.prompts ?? SECRET_PROMPTS)
  };
}

function assertPhase(state: SecretPickGameState, phase: SecretPickPhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: SecretPickGameState, playerId: string): SecretPlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function promptById(catalog: readonly SecretPrompt[], id: string): SecretPrompt {
  const prompt = catalog.find(item => item.id === id);
  if (!prompt) {
    throw new Error('Prompt is missing from the deck');
  }
  return prompt;
}

function drawPrompt(state: SecretPickGameState): {
  prompt: SecretPrompt;
  deck: string[];
  usedPromptIds: string[];
  recycled: boolean;
} {
  let deck = state.deck;
  let usedPromptIds = state.usedPromptIds;
  let recycled = false;
  if (deck.length === 0) {
    const pool = state.catalog.map(item => item.id);
    const unused = pool.filter(id => !usedPromptIds.includes(id));
    if (unused.length === 0) {
      deck = shuffle(pool, state.rng);
      usedPromptIds = [];
      recycled = true;
    } else {
      deck = shuffle(unused, state.rng);
    }
  }
  const [next, ...rest] = deck;
  return {
    prompt: promptById(state.catalog, next),
    deck: rest,
    usedPromptIds: [...usedPromptIds, next],
    recycled
  };
}

function mutualIds(players: readonly { id: string }[], picks: Record<string, string>): Set<string> {
  const matched = new Set<string>();
  players.forEach(player => {
    const target = picks[player.id];
    if (target && picks[target] === player.id && target !== player.id) {
      matched.add(player.id);
      matched.add(target);
    }
  });
  return matched;
}

function mutualPairs(state: SecretPickGameState): SecretMutual[] {
  const seen = new Set<string>();
  const pairs: SecretMutual[] = [];
  state.players.forEach(player => {
    const targetId = state.picks[player.id];
    if (!targetId || state.picks[targetId] !== player.id || targetId === player.id) {
      return;
    }
    const key = [player.id, targetId].sort().join(':');
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    pairs.push({
      aName: player.name,
      bName: playerById(state, targetId).name
    });
  });
  return pairs;
}

function hiddenEdges(state: SecretPickGameState): SecretEdge[] {
  const matched = mutualIds(state.players, state.picks);
  const revealed = new Set(state.peeked.map(edge => `${edge.fromId}->${edge.toId}`));
  return state.players.flatMap(player => {
    const toId = state.picks[player.id];
    if (!toId || matched.has(player.id)) {
      return [];
    }
    const key = `${player.id}->${toId}`;
    if (revealed.has(key)) {
      return [];
    }
    return [{
      fromId: player.id,
      toId,
      fromName: player.name,
      toName: playerById(state, toId).name
    }];
  });
}

function edge(state: SecretPickGameState, fromId: string, toId: string): SecretEdge {
  return {
    fromId,
    toId,
    fromName: playerById(state, fromId).name,
    toName: playerById(state, toId).name
  };
}

function beginRound(state: SecretPickGameState): SecretPickGameState {
  const draw = drawPrompt(state);
  return {
    ...state,
    phase: 'PROMPT',
    prompt: draw.prompt,
    pickerIndex: 0,
    picks: {},
    peeked: [],
    deck: draw.deck,
    usedPromptIds: draw.usedPromptIds,
    recycledDeck: state.recycledDeck || draw.recycled
  };
}

function awardMutuals(state: SecretPickGameState): SecretPickGameState {
  const matched = mutualIds(state.players, state.picks);
  return {
    ...state,
    players: state.players.map(player => (
      matched.has(player.id) ? { ...player, points: player.points + 1 } : player
    ))
  };
}

export function createGame(config: SecretPickConfig): SecretPickGameState {
  const checked = assertConfig(config);
  const shell: SecretPickGameState = {
    players: checked.stored.players.map(player => ({ ...player, points: 0, drinks: 0 })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'PROMPT',
    prompt: checked.catalog[0],
    pickerIndex: 0,
    picks: {},
    peeked: [],
    deck: shuffle(checked.catalog.map(item => item.id), checked.rng),
    usedPromptIds: [],
    recycledDeck: false,
    log: [],
    catalog: checked.catalog,
    config: checked.stored,
    rng: checked.rng
  };
  return beginRound(shell);
}

export function startPicking(state: SecretPickGameState): SecretPickGameState {
  assertPhase(state, 'PROMPT');
  return { ...state, phase: 'COVER', pickerIndex: 0 };
}

export function lockPick(state: SecretPickGameState, targetId: string): SecretPickGameState {
  assertPhase(state, 'PICK');
  const picker = state.players[state.pickerIndex];
  const target = targetId.trim();
  if (target === picker.id) {
    throw new Error('Pick someone else');
  }
  playerById(state, target);
  const picks = { ...state.picks, [picker.id]: target };
  const pickerIndex = state.pickerIndex + 1;
  if (pickerIndex < state.players.length) {
    return { ...state, picks, pickerIndex, phase: 'COVER' };
  }
  return awardMutuals({ ...state, picks, pickerIndex, phase: 'SPOTLIGHT' });
}

export function confirmPass(state: SecretPickGameState): SecretPickGameState {
  assertPhase(state, 'COVER');
  return { ...state, phase: 'PICK' };
}

export function peek(state: SecretPickGameState, playerId: string): SecretPickGameState {
  assertPhase(state, 'SPOTLIGHT');
  const peeker = playerById(state, playerId.trim());
  const hidden = hiddenEdges(state);
  if (hidden.length === 0) {
    throw new Error('Nothing left to peek');
  }
  const revealed = hidden[0];
  return {
    ...state,
    peeked: [...state.peeked, edge(state, revealed.fromId, revealed.toId)],
    players: state.players.map(player => (
      player.id === peeker.id ? { ...player, drinks: player.drinks + 1 } : player
    ))
  };
}

export function advance(state: SecretPickGameState): SecretPickGameState {
  assertPhase(state, 'SPOTLIGHT');
  const entry: SecretLogEntry = {
    round: state.currentRound,
    prompt: state.prompt.text,
    mutuals: mutualPairs(state),
    peeks: state.peeked.length
  };
  const logged = { ...state, log: [...state.log, entry] };
  if (state.currentRound >= state.totalRounds) {
    return { ...logged, phase: 'GAME_OVER' };
  }
  return beginRound({ ...logged, currentRound: state.currentRound + 1 });
}

export function resetGame(state: SecretPickGameState): SecretPickGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    prompts: state.catalog
  });
}

export function publicView(state: SecretPickGameState): SecretPickPublicView {
  const picking = state.phase === 'PICK' || state.phase === 'COVER';
  const picker = picking ? state.players[Math.min(state.pickerIndex, state.players.length - 1)] : null;
  const showSpotlight = state.phase === 'SPOTLIGHT';
  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    prompt: state.phase === 'GAME_OVER' ? null : state.prompt.text,
    pickerName: state.phase === 'PICK' || state.phase === 'COVER' ? picker?.name ?? null : null,
    options: state.phase === 'PICK' && picker
      ? state.players.filter(player => player.id !== picker.id).map(player => ({ id: player.id, name: player.name }))
      : [],
    mutuals: showSpotlight ? mutualPairs(state) : [],
    hiddenCount: showSpotlight ? hiddenEdges(state).length : 0,
    reveals: showSpotlight ? state.peeked : [],
    seats: state.players.map(player => ({
      id: player.id,
      name: player.name,
      points: player.points,
      drinks: player.drinks
    })),
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}
