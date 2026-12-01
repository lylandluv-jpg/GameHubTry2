import { RANK_THE_ROOM_PROMPTS } from './prompts';
import {
  RankTheRoomConfig,
  RankTheRoomGameState,
  RankTheRoomLogEntry,
  RankTheRoomPhase,
  RankTheRoomPlayer,
  RankTheRoomPrompt,
  RankTheRoomPublicView,
  RankTheRoomRanking,
  RankTheRoomSlot,
  RankTheRoomStoredConfig
} from './RankTheRoomTypes';
import {
  defaultRng,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  positionLabel,
  promptsFor,
  shuffle
} from './RankTheRoomUtils';

function assertConfig(config: RankTheRoomConfig): {
  stored: RankTheRoomStoredConfig;
  rng: () => number;
  catalog: RankTheRoomPrompt[];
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
    catalog: promptsFor(config.prompts ?? RANK_THE_ROOM_PROMPTS)
  };
}

function assertPhase(state: RankTheRoomGameState, phase: RankTheRoomPhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: RankTheRoomGameState, playerId: string): RankTheRoomPlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function promptById(catalog: readonly RankTheRoomPrompt[], id: string): RankTheRoomPrompt {
  const prompt = catalog.find(item => item.id === id);
  if (!prompt) {
    throw new Error('Prompt is missing from the deck');
  }
  return prompt;
}

function drawPrompt(state: RankTheRoomGameState): {
  prompt: RankTheRoomPrompt;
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

function slotCount(state: RankTheRoomGameState): number {
  return state.players.length - 1;
}

function othersFor(state: RankTheRoomGameState, playerId: string): RankTheRoomPlayer[] {
  return state.players.filter(player => player.id !== playerId);
}

function buildSlots(state: RankTheRoomGameState): RankTheRoomSlot[] {
  const slots = slotCount(state);
  const total = state.rankings.length;
  const result: RankTheRoomSlot[] = [];
  for (let position = 0; position < slots; position += 1) {
    const counts = new Map<string, number>();
    state.rankings.forEach(ranking => {
      const targetId = ranking.order[position];
      if (targetId) {
        counts.set(targetId, (counts.get(targetId) ?? 0) + 1);
      }
    });
    const ranked = [...counts.entries()]
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]));
    const leader = ranked[0];
    const unanimous = Boolean(leader && leader[1] === total);
    const split = ranked.length > 1 && ranked[0][1] === ranked[1][1];
    result.push({
      position,
      label: positionLabel(position),
      leaderName: leader ? playerById(state, leader[0]).name : null,
      votes: leader?.[1] ?? 0,
      total,
      unanimous,
      split,
      runners: ranked.slice(0, 3).map(([id, votes]) => ({
        name: playerById(state, id).name,
        votes
      }))
    });
  }
  return result;
}

function beginRound(state: RankTheRoomGameState): RankTheRoomGameState {
  const draw = drawPrompt(state);
  return {
    ...state,
    phase: 'RANK_HANDOFF',
    prompt: draw.prompt,
    rankOrder: state.players.map(player => player.id),
    rankIndex: 0,
    rankStep: 0,
    currentOrder: [],
    rankings: [],
    deck: draw.deck,
    usedPromptIds: draw.usedPromptIds,
    recycledDeck: state.recycledDeck || draw.recycled
  };
}

function beginReveal(state: RankTheRoomGameState): RankTheRoomGameState {
  const slots = buildSlots(state);
  const entry: RankTheRoomLogEntry = {
    round: state.currentRound,
    prompt: state.prompt.text,
    unanimousSpots: slots.filter(slot => slot.unanimous).length,
    splitSpots: slots.filter(slot => slot.split).length
  };
  return {
    ...state,
    phase: 'REVEAL',
    log: [...state.log, entry]
  };
}

export function createGame(config: RankTheRoomConfig): RankTheRoomGameState {
  const checked = assertConfig(config);
  const shell: RankTheRoomGameState = {
    players: checked.stored.players.map(player => ({ ...player })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'RANK_HANDOFF',
    prompt: checked.catalog[0],
    rankOrder: [],
    rankIndex: 0,
    rankStep: 0,
    currentOrder: [],
    rankings: [],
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

export function confirmHandoff(state: RankTheRoomGameState): RankTheRoomGameState {
  assertPhase(state, 'RANK_HANDOFF');
  return { ...state, phase: 'RANK' };
}

export function pickRank(state: RankTheRoomGameState, targetId: string): RankTheRoomGameState {
  assertPhase(state, 'RANK');
  const rankerId = state.rankOrder[state.rankIndex];
  const others = othersFor(state, rankerId);
  const slots = others.length;
  if (state.currentOrder.includes(targetId.trim())) {
    throw new Error('You already ranked that player');
  }
  if (!others.some(player => player.id === targetId.trim())) {
    throw new Error('You cannot rank yourself');
  }
  const currentOrder = [...state.currentOrder, targetId.trim()];
  if (currentOrder.length < slots) {
    return {
      ...state,
      currentOrder,
      rankStep: currentOrder.length
    };
  }
  const rankings: RankTheRoomRanking[] = [
    ...state.rankings,
    { playerId: rankerId, order: currentOrder }
  ];
  if (state.rankIndex < state.rankOrder.length - 1) {
    return {
      ...state,
      rankings,
      currentOrder: [],
      rankStep: 0,
      rankIndex: state.rankIndex + 1,
      phase: 'RANK_HANDOFF'
    };
  }
  return beginReveal({
    ...state,
    rankings,
    currentOrder: [],
    rankStep: 0
  });
}

export function nextRound(state: RankTheRoomGameState): RankTheRoomGameState {
  assertPhase(state, 'REVEAL');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return beginRound({ ...state, currentRound: state.currentRound + 1 });
}

export function resetGame(state: RankTheRoomGameState): RankTheRoomGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    prompts: state.catalog
  });
}

export function publicView(state: RankTheRoomGameState): RankTheRoomPublicView {
  const activeId = state.phase === 'RANK_HANDOFF' || state.phase === 'RANK'
    ? state.rankOrder[state.rankIndex]
    : null;
  const active = activeId ? playerById(state, activeId) : null;
  const rankerId = activeId ?? '';
  const choices = rankerId
    ? othersFor(state, rankerId).filter(player => !state.currentOrder.includes(player.id))
    : [];
  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    prompt: state.phase !== 'GAME_OVER' ? state.prompt.text : null,
    activePlayer: active ? { id: active.id, name: active.name } : null,
    rankNumber: Math.min(state.rankIndex + 1, state.rankOrder.length),
    rankCount: state.rankOrder.length,
    pickLabel: state.phase === 'RANK' ? positionLabel(state.rankStep) : null,
    choices: choices.map(player => ({ id: player.id, name: player.name })),
    slots: state.phase === 'REVEAL' || state.phase === 'GAME_OVER' ? buildSlots(state) : null,
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}