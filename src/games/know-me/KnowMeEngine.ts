import { KNOW_ME_QUESTIONS } from './questions';
import {
  KnowMeConfig,
  KnowMeGameState,
  KnowMeGuess,
  KnowMeLogEntry,
  KnowMeOption,
  KnowMePhase,
  KnowMePlayer,
  KnowMePublicView,
  KnowMeQuestion,
  KnowMeRevealGuess,
  KnowMeStanding,
  KnowMeStoredConfig
} from './KnowMeTypes';
import {
  defaultRng,
  fillPrompt,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  questionsFor,
  shuffle
} from './KnowMeUtils';

const QUESTION_VISIBLE = new Set<KnowMePhase>(['PREDICT', 'ANSWER', 'REVEAL']);

function assertConfig(config: KnowMeConfig): {
  stored: KnowMeStoredConfig;
  rng: () => number;
  catalog: KnowMeQuestion[];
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
    catalog: questionsFor(config.questions ?? KNOW_ME_QUESTIONS)
  };
}

function assertPhase(state: KnowMeGameState, phase: KnowMePhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: KnowMeGameState, playerId: string): KnowMePlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function questionById(catalog: readonly KnowMeQuestion[], id: string): KnowMeQuestion {
  const question = catalog.find(item => item.id === id);
  if (!question) {
    throw new Error('Question is missing from the deck');
  }
  return question;
}

function optionById(question: KnowMeQuestion, optionId: string): KnowMeOption {
  const option = question.options.find(item => item.id === optionId);
  if (!option) {
    throw new Error('That choice is not on this question');
  }
  return option;
}

function drawQuestion(state: KnowMeGameState): {
  question: KnowMeQuestion;
  deck: string[];
  usedQuestionIds: string[];
  recycled: boolean;
} {
  let deck = state.deck;
  let usedQuestionIds = state.usedQuestionIds;
  let recycled = false;
  if (deck.length === 0) {
    const pool = state.catalog.map(question => question.id);
    const unused = pool.filter(id => !usedQuestionIds.includes(id));
    if (unused.length === 0) {
      deck = shuffle(pool, state.rng);
      usedQuestionIds = [];
      recycled = true;
    } else {
      deck = shuffle(unused, state.rng);
    }
  }
  const [next, ...rest] = deck;
  return {
    question: questionById(state.catalog, next),
    deck: rest,
    usedQuestionIds: [...usedQuestionIds, next],
    recycled
  };
}

function beginRound(state: KnowMeGameState): KnowMeGameState {
  const draw = drawQuestion(state);
  const subject = state.players[(state.currentRound - 1) % state.players.length];
  const start = state.players.findIndex(player => player.id === subject.id);
  const predictOrder = [
    ...state.players.slice(start + 1),
    ...state.players.slice(0, start)
  ].map(player => player.id);

  return {
    ...state,
    phase: 'PREDICT_HANDOFF',
    subjectId: subject.id,
    predictOrder,
    predictIndex: 0,
    question: draw.question,
    guesses: [],
    answerOptionId: null,
    deck: draw.deck,
    usedQuestionIds: draw.usedQuestionIds,
    recycledDeck: state.recycledDeck || draw.recycled
  };
}

function standings(players: readonly KnowMePlayer[]): KnowMeStanding[] {
  return [...players]
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name))
    .map(player => ({ name: player.name, score: player.score }));
}

function revealGuesses(state: KnowMeGameState): KnowMeRevealGuess[] {
  const answer = state.answerOptionId;
  return state.guesses.map(guess => ({
    playerName: playerById(state, guess.playerId).name,
    label: optionById(state.question, guess.optionId).label,
    hit: guess.optionId === answer
  }));
}

export function createGame(config: KnowMeConfig): KnowMeGameState {
  const checked = assertConfig(config);
  const shell: KnowMeGameState = {
    players: checked.stored.players.map(player => ({ ...player, score: 0 })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'PREDICT_HANDOFF',
    subjectId: '',
    predictOrder: [],
    predictIndex: 0,
    question: checked.catalog[0],
    guesses: [],
    answerOptionId: null,
    deck: shuffle(checked.catalog.map(question => question.id), checked.rng),
    usedQuestionIds: [],
    recycledDeck: false,
    log: [],
    catalog: checked.catalog,
    config: checked.stored,
    rng: checked.rng
  };
  return beginRound(shell);
}

export function confirmHandoff(state: KnowMeGameState): KnowMeGameState {
  if (state.phase === 'PREDICT_HANDOFF') {
    return { ...state, phase: 'PREDICT' };
  }
  if (state.phase === 'SUBJECT_HANDOFF') {
    return { ...state, phase: 'ANSWER' };
  }
  throw new Error('Nobody is waiting for the phone');
}

export function submitGuess(state: KnowMeGameState, optionId: string): KnowMeGameState {
  assertPhase(state, 'PREDICT');
  const choice = optionById(state.question, optionId.trim());
  const guess: KnowMeGuess = {
    playerId: state.predictOrder[state.predictIndex],
    optionId: choice.id
  };
  const guesses = [...state.guesses, guess];
  if (state.predictIndex < state.predictOrder.length - 1) {
    return {
      ...state,
      guesses,
      predictIndex: state.predictIndex + 1,
      phase: 'PREDICT_HANDOFF'
    };
  }
  return {
    ...state,
    guesses,
    phase: 'SUBJECT_HANDOFF'
  };
}

export function submitAnswer(state: KnowMeGameState, optionId: string): KnowMeGameState {
  assertPhase(state, 'ANSWER');
  const choice = optionById(state.question, optionId.trim());
  const hits = state.guesses.filter(guess => guess.optionId === choice.id).length;
  const subject = playerById(state, state.subjectId);
  const entry: KnowMeLogEntry = {
    round: state.currentRound,
    subjectName: subject.name,
    prompt: fillPrompt(state.question.prompt, subject.name),
    answer: choice.label,
    hits,
    guesses: state.guesses.length
  };
  const awarded = new Set(
    state.guesses.filter(guess => guess.optionId === choice.id).map(guess => guess.playerId)
  );
  return {
    ...state,
    answerOptionId: choice.id,
    players: state.players.map(player => (
      awarded.has(player.id) ? { ...player, score: player.score + 1 } : player
    )),
    phase: 'REVEAL',
    log: [...state.log, entry]
  };
}

export function nextRound(state: KnowMeGameState): KnowMeGameState {
  assertPhase(state, 'REVEAL');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return beginRound({ ...state, currentRound: state.currentRound + 1 });
}

export function resetGame(state: KnowMeGameState): KnowMeGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    questions: state.catalog
  });
}

export function publicView(state: KnowMeGameState): KnowMePublicView {
  const activeId = state.phase === 'PREDICT_HANDOFF' || state.phase === 'PREDICT'
    ? state.predictOrder[state.predictIndex]
    : state.phase === 'SUBJECT_HANDOFF' || state.phase === 'ANSWER'
      ? state.subjectId
      : null;
  const active = activeId ? playerById(state, activeId) : null;
  const subjectName = state.subjectId ? playerById(state, state.subjectId).name : '';
  const showQuestion = QUESTION_VISIBLE.has(state.phase);
  const showReveal = state.phase === 'REVEAL';

  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    subjectName,
    activePlayer: active ? { id: active.id, name: active.name } : null,
    guessNumber: Math.min(state.predictIndex + 1, state.predictOrder.length),
    guessCount: state.predictOrder.length,
    prompt: showQuestion ? fillPrompt(state.question.prompt, subjectName) : null,
    options: showQuestion ? state.question.options : null,
    answerLabel: showReveal && state.answerOptionId
      ? optionById(state.question, state.answerOptionId).label
      : null,
    guesses: showReveal ? revealGuesses(state) : null,
    hits: showReveal ? state.guesses.filter(guess => guess.optionId === state.answerOptionId).length : null,
    standings: standings(state.players),
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}
