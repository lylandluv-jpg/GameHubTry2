import { RAPID_FIRE_PROMPTS } from './prompts';
import {
  RapidFireConfig,
  RapidFireGameState,
  RapidFireLeaderboardEntry,
  RapidFirePlayer,
  RapidFirePrompt,
  RapidFireResult,
  RapidFireStoredConfig
} from './RapidFireTypes';
import {
  ANSWERS_REQUIRED,
  defaultRng,
  DIFFICULTIES,
  DOUBLE_POINT_CHANCE,
  isTimerOption,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  promptsFor,
  shuffle,
  SUDDEN_DEATH_FAILS
} from './RapidFireUtils';

function assertConfig(config: RapidFireConfig): RapidFireStoredConfig & { rng: () => number } {
  if (!config.players || config.players.length < MIN_PLAYERS) {
    throw new Error('At least two players are required');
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

  if (!config.difficulties || config.difficulties.length === 0) {
    throw new Error('Select at least one difficulty');
  }

  const difficulties = [...new Set(config.difficulties)];
  if (difficulties.some(difficulty => !DIFFICULTIES.includes(difficulty))) {
    throw new Error('Unknown difficulty');
  }

  if (!isTimerOption(config.timerDuration)) {
    throw new Error('Timer must be 5, 7, or 10 seconds');
  }

  if (promptsFor(difficulties).length === 0) {
    throw new Error('No prompts match the selected difficulties');
  }

  return {
    players,
    totalRounds: config.totalRounds,
    difficulties,
    timerDuration: config.timerDuration,
    noRepeats: config.noRepeats,
    doublePoints: config.doublePoints,
    suddenDeath: config.suddenDeath,
    skipEnabled: config.skipEnabled,
    rng: config.rng ?? defaultRng
  };
}

function createPlayer(player: { id: string; name: string }, skips: number): RapidFirePlayer {
  return {
    id: player.id,
    name: player.name,
    score: 0,
    successfulRounds: 0,
    failedRounds: 0,
    consecutiveFails: 0,
    eliminated: false,
    skipsRemaining: skips
  };
}

function promptById(id: string): RapidFirePrompt {
  const prompt = RAPID_FIRE_PROMPTS.find(item => item.id === id);
  if (!prompt) {
    throw new Error('Prompt is missing from the database');
  }
  return { ...prompt, answersRequired: ANSWERS_REQUIRED };
}

function buildDeck(state: Pick<RapidFireGameState, 'config' | 'rng' | 'usedPromptIds'>): string[] {
  const exclude = state.config.noRepeats ? state.usedPromptIds : [];
  return shuffle(promptsFor(state.config.difficulties).map(prompt => prompt.id).filter(id => !exclude.includes(id)), state.rng);
}

function activePlayers(players: RapidFirePlayer[]): RapidFirePlayer[] {
  return players.filter(player => !player.eliminated);
}

function nextActiveIndex(players: RapidFirePlayer[], from: number): { index: number; wrapped: boolean } | null {
  for (let step = 1; step <= players.length; step += 1) {
    const index = (from + step) % players.length;
    if (!players[index].eliminated) {
      return { index, wrapped: index <= from };
    }
  }
  return null;
}

function blankTurn(state: RapidFireGameState): Pick<
  RapidFireGameState,
  'selectedPrompt' | 'result' | 'pointsOnOffer' | 'pointsAwarded' | 'doublePointsActive' | 'timerExpired' | 'turnStarted' | 'resultSubmitted' | 'awardedThisTurn' | 'paused' | 'pendingElimination' | 'timerValue'
> {
  return {
    selectedPrompt: null,
    result: null,
    pointsOnOffer: 1,
    pointsAwarded: 0,
    doublePointsActive: false,
    timerExpired: false,
    turnStarted: false,
    resultSubmitted: false,
    awardedThisTurn: false,
    paused: false,
    pendingElimination: false,
    timerValue: state.timerDuration
  };
}

function toGameOver(state: RapidFireGameState, endReason: 'ROUNDS' | 'LAST_STANDING'): RapidFireGameState {
  return {
    ...state,
    gamePhase: 'GAME_OVER',
    endReason,
    paused: false,
    pendingElimination: false
  };
}

export function createGame(config: RapidFireConfig): RapidFireGameState {
  const valid = assertConfig(config);
  const skips = valid.skipEnabled ? 1 : 0;
  const state: RapidFireGameState = {
    players: valid.players.map(player => createPlayer(player, skips)),
    currentPlayerIndex: 0,
    currentRound: 1,
    totalRounds: valid.totalRounds,
    selectedPrompt: null,
    timerDuration: valid.timerDuration,
    timerValue: valid.timerDuration,
    gamePhase: 'HANDOFF',
    result: null,
    pointsOnOffer: 1,
    pointsAwarded: 0,
    doublePointsActive: false,
    timerExpired: false,
    turnStarted: false,
    turnId: 0,
    resultSubmitted: false,
    awardedThisTurn: false,
    paused: false,
    pendingElimination: false,
    endReason: null,
    deck: [],
    usedPromptIds: [],
    recycledDeck: false,
    config: {
      players: valid.players.map(player => ({ ...player })),
      totalRounds: valid.totalRounds,
      difficulties: [...valid.difficulties],
      timerDuration: valid.timerDuration,
      noRepeats: valid.noRepeats,
      doublePoints: valid.doublePoints,
      suddenDeath: valid.suddenDeath,
      skipEnabled: valid.skipEnabled
    },
    rng: valid.rng
  };
  state.deck = buildDeck(state);
  return state;
}

export function getCurrentPlayer(state: RapidFireGameState): RapidFirePlayer {
  return state.players[state.currentPlayerIndex];
}

export function getNextPrompt(state: RapidFireGameState): RapidFireGameState {
  let deck = [...state.deck];
  let recycledDeck = state.recycledDeck;
  if (deck.length === 0) {
    const fresh = buildDeck(state);
    if (fresh.length === 0) {
      recycledDeck = true;
      const pool = shuffle(promptsFor(state.config.difficulties).map(prompt => prompt.id), state.rng);
      const lastId = state.usedPromptIds[state.usedPromptIds.length - 1];
      if (pool.length > 1 && pool[0] === lastId) {
        const first = pool.shift();
        if (first) {
          pool.push(first);
        }
      }
      deck = pool;
    } else {
      deck = fresh;
    }
  }

  const nextId = deck.shift();
  if (!nextId) {
    throw new Error('No prompts are available');
  }

  const doublePointsActive = state.config.doublePoints && state.rng() < DOUBLE_POINT_CHANCE;
  const selectedPrompt = promptById(nextId);
  return {
    ...state,
    deck,
    recycledDeck,
    usedPromptIds: [...state.usedPromptIds, nextId],
    selectedPrompt,
    doublePointsActive,
    pointsOnOffer: selectedPrompt.points * (doublePointsActive ? 2 : 1)
  };
}

export function startTurn(state: RapidFireGameState): RapidFireGameState {
  if (state.gamePhase !== 'HANDOFF') {
    throw new Error('Pass the phone before starting the next challenge');
  }
  if (state.turnStarted) {
    throw new Error('This turn already started');
  }
  const current = getCurrentPlayer(state);
  if (current.eliminated) {
    throw new Error('The current player is eliminated');
  }

  const drawn = state.selectedPrompt ? state : getNextPrompt(state);
  return {
    ...drawn,
    gamePhase: 'COUNTDOWN',
    turnStarted: true,
    turnId: state.turnId + 1,
    timerValue: state.timerDuration,
    timerExpired: false,
    paused: false,
    result: null,
    pointsAwarded: 0,
    resultSubmitted: false,
    awardedThisTurn: false
  };
}

export function pauseGame(state: RapidFireGameState): RapidFireGameState {
  if (state.gamePhase !== 'COUNTDOWN' || state.paused) {
    return state;
  }
  return { ...state, paused: true };
}

export function resumeGame(state: RapidFireGameState): RapidFireGameState {
  if (!state.paused) {
    return state;
  }
  return { ...state, paused: false };
}

export function markTimerComplete(state: RapidFireGameState): RapidFireGameState {
  if (state.gamePhase !== 'COUNTDOWN') {
    throw new Error('The timer is not running');
  }
  if (state.paused) {
    throw new Error('The timer is paused');
  }
  if (state.resultSubmitted) {
    throw new Error('Result already submitted');
  }
  return {
    ...state,
    gamePhase: 'RESULT',
    timerExpired: true,
    timerValue: 0,
    paused: false
  };
}

export function claimAnswers(state: RapidFireGameState): RapidFireGameState {
  if (state.gamePhase !== 'COUNTDOWN') {
    throw new Error('The challenge is not active');
  }
  if (state.paused) {
    throw new Error('Resume the timer first');
  }
  return {
    ...state,
    gamePhase: 'RESULT',
    timerExpired: false,
    paused: false
  };
}

export function awardPoints(state: RapidFireGameState, playerId: string, points: number): RapidFireGameState {
  if (state.awardedThisTurn || state.resultSubmitted) {
    throw new Error('Points already awarded for this turn');
  }
  if (!Number.isFinite(points) || points < 0) {
    throw new Error('Points must be zero or more');
  }
  if (!state.players.some(player => player.id === playerId)) {
    throw new Error('Unknown player');
  }
  return {
    ...state,
    awardedThisTurn: true,
    pointsAwarded: points,
    players: state.players.map(player => (
      player.id === playerId ? { ...player, score: player.score + points } : player
    ))
  };
}

export function submitResult(state: RapidFireGameState, result: Exclude<RapidFireResult, 'SKIPPED' | null>): RapidFireGameState {
  if (state.gamePhase !== 'RESULT') {
    throw new Error('The group can judge only after the challenge stops');
  }
  if (state.resultSubmitted || state.awardedThisTurn) {
    throw new Error('Result already submitted');
  }
  if (state.paused) {
    throw new Error('Resume the game before judging');
  }

  const success = result === 'SUCCESS';
  const points = success ? state.pointsOnOffer : 0;
  const current = getCurrentPlayer(state);
  const scored = awardPoints(state, current.id, points);
  const players = scored.players.map(player => {
    if (player.id !== current.id) {
      return player;
    }
    return {
      ...player,
      successfulRounds: player.successfulRounds + (success ? 1 : 0),
      failedRounds: player.failedRounds + (success ? 0 : 1),
      consecutiveFails: success ? 0 : player.consecutiveFails + 1
    };
  });
  const updated = players.find(player => player.id === current.id);
  const pendingElimination = Boolean(
    state.config.suddenDeath
    && updated
    && !success
    && updated.consecutiveFails >= SUDDEN_DEATH_FAILS
    && activePlayers(players).length > 1
  );

  return {
    ...scored,
    players,
    result,
    resultSubmitted: true,
    pendingElimination,
    gamePhase: 'ROUND_COMPLETE'
  };
}

export function skipPrompt(state: RapidFireGameState): RapidFireGameState {
  if (state.gamePhase !== 'COUNTDOWN') {
    throw new Error('A prompt can only be skipped during the challenge');
  }
  if (state.paused) {
    throw new Error('Resume the timer before skipping');
  }
  const current = getCurrentPlayer(state);
  if (current.skipsRemaining <= 0) {
    throw new Error('No skips remaining');
  }
  return {
    ...state,
    players: state.players.map(player => (
      player.id === current.id ? { ...player, skipsRemaining: player.skipsRemaining - 1 } : player
    )),
    result: 'SKIPPED',
    pointsAwarded: 0,
    resultSubmitted: true,
    awardedThisTurn: true,
    timerExpired: false,
    paused: false,
    gamePhase: 'ROUND_COMPLETE'
  };
}

export function resolveElimination(state: RapidFireGameState, eliminate: boolean): RapidFireGameState {
  if (!state.pendingElimination) {
    throw new Error('Nobody is waiting on an elimination vote');
  }
  const players = state.players.map((player, index) => {
    if (index !== state.currentPlayerIndex) {
      return player;
    }
    return {
      ...player,
      eliminated: eliminate ? true : player.eliminated,
      consecutiveFails: 0
    };
  });
  const next: RapidFireGameState = {
    ...state,
    players,
    pendingElimination: false
  };
  if (activePlayers(players).length <= 1) {
    return toGameOver(next, 'LAST_STANDING');
  }
  return next;
}

export function nextPlayer(state: RapidFireGameState): RapidFireGameState {
  if (state.gamePhase !== 'ROUND_COMPLETE') {
    throw new Error('Finish the current turn before advancing');
  }
  if (state.pendingElimination) {
    throw new Error('Resolve the elimination vote first');
  }
  if (activePlayers(state.players).length <= 1) {
    return toGameOver(state, 'LAST_STANDING');
  }

  const following = nextActiveIndex(state.players, state.currentPlayerIndex);
  if (!following) {
    return toGameOver(state, 'LAST_STANDING');
  }

  const nextRound = following.wrapped ? state.currentRound + 1 : state.currentRound;
  if (nextRound > state.totalRounds) {
    return toGameOver(state, 'ROUNDS');
  }

  return {
    ...state,
    ...blankTurn(state),
    players: state.players.map(player => ({ ...player })),
    currentPlayerIndex: following.index,
    currentRound: nextRound,
    gamePhase: 'HANDOFF'
  };
}

export function getLeaderboard(state: RapidFireGameState): RapidFireLeaderboardEntry[] {
  const sorted = [...state.players].sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.name.localeCompare(b.name);
  });

  let previousScore: number | null = null;
  let rank = 0;
  return sorted.map((player, index) => {
    if (previousScore !== player.score) {
      rank = index + 1;
      previousScore = player.score;
    }
    return {
      id: player.id,
      name: player.name,
      score: player.score,
      rank,
      eliminated: player.eliminated
    };
  });
}

export function getWinners(state: RapidFireGameState): RapidFireLeaderboardEntry[] {
  const board = getLeaderboard(state);
  if (state.endReason === 'LAST_STANDING') {
    const survivors = new Set(activePlayers(state.players).map(player => player.id));
    return board.filter(entry => survivors.has(entry.id));
  }
  const top = board[0]?.score ?? 0;
  return board.filter(entry => entry.score === top);
}

export function isGameComplete(state: RapidFireGameState): boolean {
  return state.gamePhase === 'GAME_OVER';
}

export function resetGame(state: RapidFireGameState): RapidFireGameState {
  return createGame({
    ...state.config,
    rng: state.rng
  });
}
