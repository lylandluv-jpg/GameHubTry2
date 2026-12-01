import { SECRETS } from './secrets';
import {
  Answer,
  Secret,
  SecretCategory,
  TwentyQuestionsConfig,
  TwentyQuestionsGameState,
  TwentyQuestionsLeaderboardEntry,
  TwentyQuestionsPlayer,
  TwentyQuestionsPublicView,
  TwentyQuestionsStoredConfig
} from './TwentyQuestionsTypes';
import {
  CATEGORIES,
  DEAL_SIZE,
  defaultRng,
  GUESSER_POINTS,
  isTimerOption,
  KEEPER_POINTS,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  QUESTION_LIMIT,
  secretsFor,
  shuffle
} from './TwentyQuestionsUtils';

function assertConfig(config: TwentyQuestionsConfig): {
  stored: TwentyQuestionsStoredConfig;
  rng: () => number;
  catalog: Secret[];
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
  if (!config.categories || config.categories.length === 0) {
    throw new Error('Select at least one category');
  }
  const categories = [...new Set(config.categories)];
  if (categories.some(category => !CATEGORIES.includes(category))) {
    throw new Error('Unknown category');
  }
  if (!isTimerOption(config.timerSeconds)) {
    throw new Error('Timer must be 60, 90, or 120 seconds');
  }
  const catalog = config.secrets ?? SECRETS;
  if (secretsFor(categories, catalog).length < DEAL_SIZE) {
    throw new Error('The deck needs at least three secrets');
  }
  return {
    stored: {
      players,
      totalRounds: config.totalRounds,
      categories,
      timerSeconds: config.timerSeconds
    },
    rng: config.rng ?? defaultRng,
    catalog
  };
}

function createPlayer(player: { id: string; name: string }): TwentyQuestionsPlayer {
  return { id: player.id, name: player.name, score: 0, kept: 0, solved: 0 };
}

function requirePhase(state: TwentyQuestionsGameState, phase: TwentyQuestionsGameState['phase']): void {
  if (state.phase !== phase) {
    throw new Error(`Cannot do that during ${state.phase}`);
  }
}

function secretById(catalog: readonly Secret[], id: string): Secret {
  const secret = catalog.find(item => item.id === id);
  if (!secret) {
    throw new Error('Secret is missing from the deck');
  }
  return secret;
}

function matchingIds(state: Pick<TwentyQuestionsGameState, 'config' | 'catalog'>): string[] {
  return secretsFor(state.config.categories, state.catalog).map(item => item.id);
}

function deal(state: TwentyQuestionsGameState): Pick<TwentyQuestionsGameState, 'options' | 'deck' | 'usedSecretIds' | 'recycledDeck'> {
  let deck = state.deck.filter(id => !state.usedSecretIds.includes(id));
  let usedSecretIds = state.usedSecretIds;
  let recycledDeck = state.recycledDeck;
  if (deck.length < DEAL_SIZE) {
    deck = shuffle(matchingIds(state), state.rng);
    usedSecretIds = [];
    recycledDeck = state.usedSecretIds.length > 0;
  }
  const options = deck.slice(0, DEAL_SIZE).map(id => secretById(state.catalog, id));
  return {
    options,
    deck: deck.slice(DEAL_SIZE),
    usedSecretIds: [...usedSecretIds, ...options.map(option => option.id)],
    recycledDeck
  };
}

function blankRound(timerSeconds: number): Pick<
  TwentyQuestionsGameState,
  'secret' | 'asked' | 'answers' | 'solved' | 'timerRemaining'
> {
  return {
    secret: null,
    asked: 0,
    answers: [],
    solved: null,
    timerRemaining: timerSeconds
  };
}

function keeper(state: TwentyQuestionsGameState): TwentyQuestionsPlayer {
  return state.players[state.keeperIndex];
}

function award(state: TwentyQuestionsGameState, solved: boolean): TwentyQuestionsPlayer[] {
  const keeperId = keeper(state).id;
  return state.players.map(player => {
    if (solved && player.id !== keeperId) {
      return { ...player, score: player.score + GUESSER_POINTS, solved: player.solved + 1 };
    }
    if (!solved && player.id === keeperId) {
      return { ...player, score: player.score + KEEPER_POINTS, kept: player.kept + 1 };
    }
    return player;
  });
}

function openRound(state: TwentyQuestionsGameState, keeperIndex: number, round: number): TwentyQuestionsGameState {
  const dealt = deal(state);
  return {
    ...state,
    ...blankRound(state.timerSeconds),
    ...dealt,
    currentRound: round,
    keeperIndex,
    phase: 'HANDOFF'
  };
}

export function createGame(config: TwentyQuestionsConfig): TwentyQuestionsGameState {
  const valid = assertConfig(config);
  const seeded: TwentyQuestionsGameState = {
    players: valid.stored.players.map(createPlayer),
    currentRound: 1,
    totalRounds: valid.stored.totalRounds,
    keeperIndex: 0,
    phase: 'HANDOFF',
    options: [],
    secret: null,
    asked: 0,
    answers: [],
    solved: null,
    timerSeconds: valid.stored.timerSeconds,
    timerRemaining: valid.stored.timerSeconds,
    deck: [],
    usedSecretIds: [],
    recycledDeck: false,
    catalog: valid.catalog,
    config: valid.stored,
    rng: valid.rng
  };
  return openRound({ ...seeded, deck: shuffle(matchingIds(seeded), seeded.rng) }, 0, 1);
}

export function resetGame(state: TwentyQuestionsGameState): TwentyQuestionsGameState {
  return createGame({
    ...state.config,
    rng: state.rng,
    secrets: state.catalog
  });
}

export function confirmHandoff(state: TwentyQuestionsGameState): TwentyQuestionsGameState {
  requirePhase(state, 'HANDOFF');
  return { ...state, phase: 'PICK' };
}

export function pickSecret(state: TwentyQuestionsGameState, secretId: string): TwentyQuestionsGameState {
  requirePhase(state, 'PICK');
  const secret = state.options.find(option => option.id === secretId);
  if (!secret) {
    throw new Error('Pick one of the dealt secrets');
  }
  return {
    ...state,
    secret,
    timerRemaining: state.timerSeconds,
    phase: 'QUESTION'
  };
}

export function answerQuestion(state: TwentyQuestionsGameState, answer: Answer): TwentyQuestionsGameState {
  requirePhase(state, 'QUESTION');
  if (answer !== 'YES' && answer !== 'NO') {
    throw new Error('Answer yes or no');
  }
  const asked = state.asked + 1;
  const next = {
    ...state,
    asked,
    answers: [...state.answers, answer]
  };
  if (asked >= QUESTION_LIMIT) {
    return { ...next, phase: 'FINAL_GUESS' };
  }
  return next;
}

export function requestGuess(state: TwentyQuestionsGameState): TwentyQuestionsGameState {
  requirePhase(state, 'QUESTION');
  if (state.asked >= QUESTION_LIMIT) {
    return { ...state, phase: 'FINAL_GUESS' };
  }
  return { ...state, phase: 'GUESS' };
}

export function rejectGuess(state: TwentyQuestionsGameState): TwentyQuestionsGameState {
  requirePhase(state, 'GUESS');
  const asked = state.asked + 1;
  if (asked >= QUESTION_LIMIT) {
    return { ...state, asked, phase: 'FINAL_GUESS' };
  }
  return { ...state, asked, phase: 'QUESTION' };
}

export function acceptGuess(state: TwentyQuestionsGameState): TwentyQuestionsGameState {
  if (state.phase !== 'GUESS' && state.phase !== 'FINAL_GUESS') {
    throw new Error(`Cannot do that during ${state.phase}`);
  }
  return {
    ...state,
    solved: true,
    players: award(state, true),
    phase: 'REVEAL'
  };
}

export function missFinalGuess(state: TwentyQuestionsGameState): TwentyQuestionsGameState {
  requirePhase(state, 'FINAL_GUESS');
  return {
    ...state,
    solved: false,
    players: award(state, false),
    phase: 'REVEAL'
  };
}

export function tick(state: TwentyQuestionsGameState): TwentyQuestionsGameState {
  if (state.phase !== 'QUESTION') {
    return state;
  }
  if (state.timerRemaining <= 1) {
    return { ...state, timerRemaining: 0, phase: 'FINAL_GUESS' };
  }
  return { ...state, timerRemaining: state.timerRemaining - 1 };
}

export function nextRound(state: TwentyQuestionsGameState): TwentyQuestionsGameState {
  requirePhase(state, 'REVEAL');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  const keeperIndex = (state.keeperIndex + 1) % state.players.length;
  return openRound(state, keeperIndex, state.currentRound + 1);
}

export function getLeaderboard(state: TwentyQuestionsGameState): TwentyQuestionsLeaderboardEntry[] {
  const sorted = [...state.players].sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }
    return left.name.localeCompare(right.name);
  });
  let lastScore = Number.POSITIVE_INFINITY;
  let lastRank = 0;
  return sorted.map((player, index) => {
    if (player.score !== lastScore) {
      lastRank = index + 1;
      lastScore = player.score;
    }
    return {
      id: player.id,
      name: player.name,
      score: player.score,
      rank: lastRank
    };
  });
}

export function getWinners(state: TwentyQuestionsGameState): TwentyQuestionsLeaderboardEntry[] {
  const board = getLeaderboard(state);
  const top = board[0]?.score ?? 0;
  return board.filter(entry => entry.score === top);
}

export function publicView(state: TwentyQuestionsGameState): TwentyQuestionsPublicView {
  const revealed = state.phase === 'REVEAL' || state.phase === 'GAME_OVER';
  const currentKeeper = keeper(state);
  const winners = getWinners(state);
  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    keeper: { id: currentKeeper.id, name: currentKeeper.name },
    guesserNames: state.players.filter(player => player.id !== currentKeeper.id).map(player => player.name),
    options: state.phase === 'PICK' ? state.options : [],
    secret: revealed ? state.secret : null,
    asked: state.asked,
    questionLimit: QUESTION_LIMIT,
    yesCount: state.answers.filter(answer => answer === 'YES').length,
    noCount: state.answers.filter(answer => answer === 'NO').length,
    answers: state.phase === 'HANDOFF' || state.phase === 'PICK' ? [] : state.answers,
    solved: revealed ? state.solved : null,
    timerSeconds: state.timerSeconds,
    timerRemaining: state.timerRemaining,
    leaderboard: getLeaderboard(state),
    winners,
    anyoneScored: winners.some(winner => winner.score > 0)
  };
}

export function isKnownCategory(value: string): value is SecretCategory {
  return CATEGORIES.includes(value as SecretCategory);
}
