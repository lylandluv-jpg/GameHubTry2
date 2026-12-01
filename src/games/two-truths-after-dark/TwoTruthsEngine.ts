import {
  TwoTruthsConfig,
  TwoTruthsGameState,
  TwoTruthsGuess,
  TwoTruthsGuessResult,
  TwoTruthsLogEntry,
  TwoTruthsPhase,
  TwoTruthsPlayer,
  TwoTruthsPublicView,
  TwoTruthsStatementView,
  TwoTruthsStoredConfig
} from './TwoTruthsTypes';
import {
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  STATEMENT_LABELS
} from './TwoTruthsUtils';

function assertConfig(config: TwoTruthsConfig): TwoTruthsStoredConfig {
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
  return { players, totalRounds: config.totalRounds };
}

function assertPhase(state: TwoTruthsGameState, phase: TwoTruthsPhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: TwoTruthsGameState, playerId: string): TwoTruthsPlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function storytellerForRound(players: readonly { id: string }[], round: number): string {
  return players[(round - 1) % players.length].id;
}

function guessers(state: TwoTruthsGameState): string[] {
  return state.players.filter(player => player.id !== state.storytellerId).map(player => player.id);
}

function statementViews(statements: readonly string[]): TwoTruthsStatementView[] {
  return statements.map((text, index) => ({
    index,
    label: STATEMENT_LABELS[index],
    text
  }));
}

function beginRound(state: TwoTruthsGameState): TwoTruthsGameState {
  const storytellerId = storytellerForRound(state.players, state.currentRound);
  const order = guessers({ ...state, storytellerId });
  return {
    ...state,
    phase: 'STORY_HANDOFF',
    storytellerId,
    statements: [],
    lieIndex: null,
    guessOrder: order,
    guessIndex: 0,
    guesses: []
  };
}

export function createGame(config: TwoTruthsConfig): TwoTruthsGameState {
  const stored = assertConfig(config);
  const shell: TwoTruthsGameState = {
    players: stored.players.map(player => ({ ...player, drinks: 0 })),
    currentRound: 1,
    totalRounds: stored.totalRounds,
    phase: 'STORY_HANDOFF',
    storytellerId: '',
    statements: [],
    lieIndex: null,
    guessOrder: [],
    guessIndex: 0,
    guesses: [],
    log: [],
    config: stored
  };
  return beginRound(shell);
}

export function confirmHandoff(state: TwoTruthsGameState): TwoTruthsGameState {
  if (state.phase === 'STORY_HANDOFF') {
    return { ...state, phase: 'COMPOSE' };
  }
  if (state.phase === 'GUESS_HANDOFF') {
    return { ...state, phase: 'GUESS' };
  }
  throw new Error('Nobody is waiting for the phone');
}

export function submitStatements(
  state: TwoTruthsGameState,
  statements: readonly string[],
  lieIndex: number
): TwoTruthsGameState {
  assertPhase(state, 'COMPOSE');
  const cleaned = statements.map(item => item.trim());
  if (cleaned.length !== 3 || cleaned.some(item => item.length === 0)) {
    throw new Error('Enter three statements');
  }
  if (!Number.isInteger(lieIndex) || lieIndex < 0 || lieIndex > 2) {
    throw new Error('Mark which statement is the lie');
  }
  return {
    ...state,
    statements: cleaned,
    lieIndex,
    phase: 'READ_ALOUD'
  };
}

export function beginGuessing(state: TwoTruthsGameState): TwoTruthsGameState {
  assertPhase(state, 'READ_ALOUD');
  if (state.guessOrder.length === 0) {
    throw new Error('There is nobody to guess');
  }
  return { ...state, phase: 'GUESS_HANDOFF' };
}

export function submitGuess(state: TwoTruthsGameState, statementIndex: number): TwoTruthsGameState {
  assertPhase(state, 'GUESS');
  if (state.lieIndex === null) {
    throw new Error('The storyteller has not locked the lie');
  }
  if (!Number.isInteger(statementIndex) || statementIndex < 0 || statementIndex > 2) {
    throw new Error('Pick statement A, B, or C');
  }
  const playerId = state.guessOrder[state.guessIndex];
  const guess: TwoTruthsGuess = { playerId, statementIndex };
  const guesses = [...state.guesses, guess];
  if (state.guessIndex < state.guessOrder.length - 1) {
    return {
      ...state,
      guesses,
      guessIndex: state.guessIndex + 1,
      phase: 'GUESS_HANDOFF'
    };
  }
  return settleRound({ ...state, guesses, phase: 'REVEAL' });
}

function settleRound(state: TwoTruthsGameState): TwoTruthsGameState {
  if (state.lieIndex === null) {
    throw new Error('The lie is missing');
  }
  const storyteller = playerById(state, state.storytellerId);
  const wrongIds = state.guesses
    .filter(guess => guess.statementIndex !== state.lieIndex)
    .map(guess => guess.playerId);
  const roomCaughtLie = state.guesses.some(guess => guess.statementIndex === state.lieIndex);
  const storytellerDrinks = roomCaughtLie;

  const entry: TwoTruthsLogEntry = {
    round: state.currentRound,
    storytellerName: storyteller.name,
    statements: state.statements,
    lieIndex: state.lieIndex,
    roomCaughtLie,
    wrongGuessers: wrongIds.map(id => playerById(state, id).name)
  };

  const players = state.players.map(player => {
    let drinks = player.drinks;
    if (wrongIds.includes(player.id)) {
      drinks += 1;
    }
    if (storytellerDrinks && player.id === state.storytellerId) {
      drinks += 1;
    }
    return { ...player, drinks };
  });

  return {
    ...state,
    players,
    phase: 'REVEAL',
    log: [...state.log, entry]
  };
}

export function nextRound(state: TwoTruthsGameState): TwoTruthsGameState {
  assertPhase(state, 'REVEAL');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return beginRound({ ...state, currentRound: state.currentRound + 1 });
}

export function resetGame(state: TwoTruthsGameState): TwoTruthsGameState {
  return createGame(state.config);
}

export function publicView(state: TwoTruthsGameState): TwoTruthsPublicView {
  const storytellerName = state.storytellerId ? playerById(state, state.storytellerId).name : '';
  const activeId = state.phase === 'GUESS_HANDOFF' || state.phase === 'GUESS'
    ? state.guessOrder[state.guessIndex]
    : state.phase === 'STORY_HANDOFF' || state.phase === 'COMPOSE'
      ? state.storytellerId
      : null;
  const active = activeId ? playerById(state, activeId) : null;

  const showStatements = state.statements.length === 3 && (
    state.phase === 'READ_ALOUD' ||
    state.phase === 'GUESS_HANDOFF' ||
    state.phase === 'GUESS' ||
    state.phase === 'REVEAL'
  );

  let guessResults: TwoTruthsGuessResult[] | null = null;
  let storytellerDrinks: boolean | null = null;
  if (state.phase === 'REVEAL' && state.lieIndex !== null) {
    storytellerDrinks = state.guesses.some(guess => guess.statementIndex === state.lieIndex);
    guessResults = state.guesses.map(guess => ({
      playerName: playerById(state, guess.playerId).name,
      pickedIndex: guess.statementIndex,
      pickedLabel: STATEMENT_LABELS[guess.statementIndex],
      correct: guess.statementIndex === state.lieIndex
    }));
  }

  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    storytellerName,
    activePlayer: active ? { id: active.id, name: active.name } : null,
    guessNumber: Math.min(state.guessIndex + 1, state.guessOrder.length),
    guessCount: state.guessOrder.length,
    statements: showStatements ? statementViews(state.statements) : null,
    composePlaceholders: state.phase === 'COMPOSE' ? ['Truth 1', 'Truth 2', 'Lie'] : null,
    guessResults,
    lieIndex: state.phase === 'REVEAL' ? state.lieIndex : null,
    lieLabel: state.phase === 'REVEAL' && state.lieIndex !== null ? STATEMENT_LABELS[state.lieIndex] : null,
    storytellerDrinks,
    standings: [...state.players]
      .sort((left, right) => right.drinks - left.drinks || left.name.localeCompare(right.name))
      .map(player => ({ name: player.name, drinks: player.drinks })),
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}