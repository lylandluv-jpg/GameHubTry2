import { MOST_LIKELY_TO_DRINK_PROMPTS } from './prompts';
import {
  MostLikelyToDrinkConfig,
  MostLikelyToDrinkGameState,
  MostLikelyToDrinkLogEntry,
  MostLikelyToDrinkPhase,
  MostLikelyToDrinkPlayer,
  MostLikelyToDrinkPrompt,
  MostLikelyToDrinkPublicView,
  MostLikelyToDrinkSeat,
  MostLikelyToDrinkStoredConfig
} from './MostLikelyToDrinkTypes';
import {
  defaultRng,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  penaltyLabel,
  promptsFor,
  shuffle
} from './MostLikelyToDrinkUtils';

const PROMPT_VISIBLE = new Set<MostLikelyToDrinkPhase>(['POINT', 'PENALTY']);

function assertConfig(config: MostLikelyToDrinkConfig): {
  stored: MostLikelyToDrinkStoredConfig;
  rng: () => number;
  catalog: MostLikelyToDrinkPrompt[];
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
    catalog: promptsFor(config.prompts ?? MOST_LIKELY_TO_DRINK_PROMPTS)
  };
}

function assertPhase(state: MostLikelyToDrinkGameState, phase: MostLikelyToDrinkPhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: MostLikelyToDrinkGameState, playerId: string): MostLikelyToDrinkPlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function promptById(catalog: readonly MostLikelyToDrinkPrompt[], id: string): MostLikelyToDrinkPrompt {
  const prompt = catalog.find(item => item.id === id);
  if (!prompt) {
    throw new Error('Prompt is missing from the deck');
  }
  return prompt;
}

function drawPrompt(state: MostLikelyToDrinkGameState): {
  prompt: MostLikelyToDrinkPrompt;
  deck: string[];
  usedPromptIds: string[];
  recycled: boolean;
} {
  let deck = state.deck;
  let usedPromptIds = state.usedPromptIds;
  let recycled = false;
  if (deck.length === 0) {
    const pool = state.catalog.map(prompt => prompt.id);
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

function beginRound(state: MostLikelyToDrinkGameState): MostLikelyToDrinkGameState {
  const draw = drawPrompt(state);
  return {
    ...state,
    phase: 'POINT',
    prompt: draw.prompt,
    chosenId: null,
    deck: draw.deck,
    usedPromptIds: draw.usedPromptIds,
    recycledDeck: state.recycledDeck || draw.recycled
  };
}

function seats(players: readonly MostLikelyToDrinkPlayer[]): MostLikelyToDrinkSeat[] {
  return players.map(player => ({
    id: player.id,
    name: player.name,
    drinks: player.drinks
  }));
}

function tally(players: readonly MostLikelyToDrinkPlayer[]): MostLikelyToDrinkSeat[] {
  return [...seats(players)].sort(
    (left, right) => right.drinks - left.drinks || left.name.localeCompare(right.name)
  );
}

function settle(state: MostLikelyToDrinkGameState, taken: boolean): MostLikelyToDrinkGameState {
  if (!state.chosenId) {
    throw new Error('The room has not pointed yet');
  }
  const chosen = playerById(state, state.chosenId);
  const entry: MostLikelyToDrinkLogEntry = {
    round: state.currentRound,
    prompt: state.prompt.text,
    playerName: chosen.name,
    sips: taken ? state.prompt.sips : 0,
    taken
  };
  const settled: MostLikelyToDrinkGameState = {
    ...state,
    players: state.players.map(player => (
      taken && player.id === chosen.id
        ? { ...player, drinks: player.drinks + state.prompt.sips }
        : player
    )),
    log: [...state.log, entry]
  };
  if (state.currentRound >= state.totalRounds) {
    return { ...settled, phase: 'GAME_OVER' };
  }
  return beginRound({ ...settled, currentRound: state.currentRound + 1 });
}

export function createGame(config: MostLikelyToDrinkConfig): MostLikelyToDrinkGameState {
  const checked = assertConfig(config);
  const shell: MostLikelyToDrinkGameState = {
    players: checked.stored.players.map(player => ({ ...player, drinks: 0 })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'POINT',
    prompt: checked.catalog[0],
    chosenId: null,
    deck: shuffle(checked.catalog.map(prompt => prompt.id), checked.rng),
    usedPromptIds: [],
    recycledDeck: false,
    log: [],
    catalog: checked.catalog,
    config: checked.stored,
    rng: checked.rng
  };
  return beginRound(shell);
}

export function pointAt(state: MostLikelyToDrinkGameState, playerId: string): MostLikelyToDrinkGameState {
  assertPhase(state, 'POINT');
  const player = playerById(state, playerId.trim());
  return {
    ...state,
    phase: 'PENALTY',
    chosenId: player.id
  };
}

export function undoPoint(state: MostLikelyToDrinkGameState): MostLikelyToDrinkGameState {
  assertPhase(state, 'PENALTY');
  return {
    ...state,
    phase: 'POINT',
    chosenId: null
  };
}

export function takePenalty(state: MostLikelyToDrinkGameState): MostLikelyToDrinkGameState {
  assertPhase(state, 'PENALTY');
  return settle(state, true);
}

export function passPenalty(state: MostLikelyToDrinkGameState): MostLikelyToDrinkGameState {
  assertPhase(state, 'PENALTY');
  return settle(state, false);
}

export function resetGame(state: MostLikelyToDrinkGameState): MostLikelyToDrinkGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    prompts: state.catalog
  });
}

export function publicView(state: MostLikelyToDrinkGameState): MostLikelyToDrinkPublicView {
  const ranked = tally(state.players);
  const top = ranked[0]?.drinks ?? 0;
  const chosen = state.chosenId ? playerById(state, state.chosenId) : null;
  const showPrompt = PROMPT_VISIBLE.has(state.phase);

  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    prompt: showPrompt ? state.prompt.text : null,
    sips: showPrompt ? state.prompt.sips : null,
    penaltyLabel: showPrompt ? penaltyLabel(state.prompt.sips) : null,
    chosenName: state.phase === 'PENALTY' && chosen ? chosen.name : null,
    seats: seats(state.players),
    tally: ranked,
    spotlight: state.phase === 'GAME_OVER'
      ? ranked.filter(player => player.drinks === top && top > 0).map(player => player.name)
      : [],
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}
