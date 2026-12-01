import { CONFESSIONAL_COUNT_QUESTIONS } from './questions';
import {
  ConfessionalCountAnswer,
  ConfessionalCountConfig,
  ConfessionalCountGameState,
  ConfessionalCountLogEntry,
  ConfessionalCountPhase,
  ConfessionalCountPlayer,
  ConfessionalCountPublicView,
  ConfessionalCountQuestion,
  ConfessionalCountRevealName,
  ConfessionalCountStoredConfig
} from './ConfessionalCountTypes';
import {
  defaultRng,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  questionsFor,
  REVEAL_PENALTY_SIPS,
  shuffle
} from './ConfessionalCountUtils';

function assertConfig(config: ConfessionalCountConfig): {
  stored: ConfessionalCountStoredConfig;
  rng: () => number;
  catalog: ConfessionalCountQuestion[];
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
    catalog: questionsFor(config.questions ?? CONFESSIONAL_COUNT_QUESTIONS)
  };
}

function assertPhase(state: ConfessionalCountGameState, phase: ConfessionalCountPhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: ConfessionalCountGameState, playerId: string): ConfessionalCountPlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function questionById(catalog: readonly ConfessionalCountQuestion[], id: string): ConfessionalCountQuestion {
  const question = catalog.find(item => item.id === id);
  if (!question) {
    throw new Error('Question is missing from the deck');
  }
  return question;
}

function drawQuestion(state: ConfessionalCountGameState): {
  question: ConfessionalCountQuestion;
  deck: string[];
  usedQuestionIds: string[];
  recycled: boolean;
} {
  let deck = state.deck;
  let usedQuestionIds = state.usedQuestionIds;
  let recycled = false;
  if (deck.length === 0) {
    const pool = state.catalog.map(item => item.id);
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

function beginRound(state: ConfessionalCountGameState): ConfessionalCountGameState {
  const draw = drawQuestion(state);
  return {
    ...state,
    phase: 'ANSWER_HANDOFF',
    question: draw.question,
    answerOrder: state.players.map(player => player.id),
    answerIndex: 0,
    answers: [],
    revealPayerId: null,
    deck: draw.deck,
    usedQuestionIds: draw.usedQuestionIds,
    recycledDeck: state.recycledDeck || draw.recycled
  };
}

function counts(answers: readonly ConfessionalCountAnswer[]): { yes: number; no: number } {
  const yes = answers.filter(item => item.yes).length;
  return { yes, no: answers.length - yes };
}

function closeRound(
  state: ConfessionalCountGameState,
  revealed: boolean,
  payerId: string | null
): ConfessionalCountGameState {
  const tally = counts(state.answers);
  const entry: ConfessionalCountLogEntry = {
    round: state.currentRound,
    question: state.question.text,
    yesCount: tally.yes,
    noCount: tally.no,
    revealed,
    payerName: payerId ? playerById(state, payerId).name : null
  };
  const players = payerId && revealed
    ? state.players.map(player => (
      player.id === payerId
        ? { ...player, penaltyDrinks: player.penaltyDrinks + REVEAL_PENALTY_SIPS }
        : player
    ))
    : state.players;
  const settled: ConfessionalCountGameState = {
    ...state,
    players,
    log: [...state.log, entry]
  };
  if (state.currentRound >= state.totalRounds) {
    return { ...settled, phase: 'GAME_OVER' };
  }
  return beginRound({ ...settled, currentRound: state.currentRound + 1 });
}

export function createGame(config: ConfessionalCountConfig): ConfessionalCountGameState {
  const checked = assertConfig(config);
  const shell: ConfessionalCountGameState = {
    players: checked.stored.players.map(player => ({ ...player, penaltyDrinks: 0 })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'ANSWER_HANDOFF',
    question: checked.catalog[0],
    answerOrder: [],
    answerIndex: 0,
    answers: [],
    revealPayerId: null,
    deck: shuffle(checked.catalog.map(item => item.id), checked.rng),
    usedQuestionIds: [],
    recycledDeck: false,
    log: [],
    catalog: checked.catalog,
    config: checked.stored,
    rng: checked.rng
  };
  return beginRound(shell);
}

export function confirmHandoff(state: ConfessionalCountGameState): ConfessionalCountGameState {
  assertPhase(state, 'ANSWER_HANDOFF');
  return { ...state, phase: 'ANSWER' };
}

export function submitAnswer(state: ConfessionalCountGameState, yes: boolean): ConfessionalCountGameState {
  assertPhase(state, 'ANSWER');
  const playerId = state.answerOrder[state.answerIndex];
  if (state.answers.some(item => item.playerId === playerId)) {
    throw new Error('This player already answered');
  }
  const answers = [...state.answers, { playerId, yes }];
  if (state.answerIndex < state.answerOrder.length - 1) {
    return {
      ...state,
      answers,
      answerIndex: state.answerIndex + 1,
      phase: 'ANSWER_HANDOFF'
    };
  }
  return { ...state, answers, phase: 'TALLY' };
}

export function keepSecret(state: ConfessionalCountGameState): ConfessionalCountGameState {
  assertPhase(state, 'TALLY');
  return closeRound(state, false, null);
}

export function beginReveal(state: ConfessionalCountGameState): ConfessionalCountGameState {
  assertPhase(state, 'TALLY');
  return { ...state, phase: 'REVEAL_PENALTY' };
}

export function payToReveal(state: ConfessionalCountGameState, playerId: string): ConfessionalCountGameState {
  assertPhase(state, 'REVEAL_PENALTY');
  const payer = playerById(state, playerId.trim());
  return {
    ...state,
    phase: 'REVEAL',
    revealPayerId: payer.id
  };
}

export function finishReveal(state: ConfessionalCountGameState): ConfessionalCountGameState {
  assertPhase(state, 'REVEAL');
  if (!state.revealPayerId) {
    throw new Error('Nobody paid to reveal');
  }
  return closeRound(state, true, state.revealPayerId);
}

export function resetGame(state: ConfessionalCountGameState): ConfessionalCountGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    questions: state.catalog
  });
}

export function publicView(state: ConfessionalCountGameState): ConfessionalCountPublicView {
  const activeId = state.phase === 'ANSWER_HANDOFF' || state.phase === 'ANSWER'
    ? state.answerOrder[state.answerIndex]
    : null;
  const active = activeId ? playerById(state, activeId) : null;
  const showQuestion = state.phase !== 'GAME_OVER';
  const tally = counts(state.answers);
  const showCounts = state.phase === 'TALLY' || state.phase === 'REVEAL_PENALTY' || state.phase === 'REVEAL';
  let revealedNames: ConfessionalCountRevealName[] | null = null;
  if (state.phase === 'REVEAL' && state.answers.length > 0) {
    revealedNames = state.answers.map(answer => ({
      name: playerById(state, answer.playerId).name,
      yes: answer.yes
    })).sort((left, right) => Number(right.yes) - Number(left.yes) || left.name.localeCompare(right.name));
  }

  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    question: showQuestion ? state.question.text : null,
    activePlayer: active ? { id: active.id, name: active.name } : null,
    answerNumber: Math.min(state.answerIndex + 1, state.answerOrder.length),
    answerCount: state.answerOrder.length,
    yesCount: showCounts ? tally.yes : null,
    noCount: showCounts ? tally.no : null,
    revealPenaltySips: REVEAL_PENALTY_SIPS,
    payerName: state.revealPayerId ? playerById(state, state.revealPayerId).name : null,
    revealedNames,
    seats: state.players.map(player => ({
      id: player.id,
      name: player.name,
      penaltyDrinks: player.penaltyDrinks
    })),
    tally: [...state.players]
      .sort((left, right) => right.penaltyDrinks - left.penaltyDrinks || left.name.localeCompare(right.name))
      .map(player => ({ name: player.name, penaltyDrinks: player.penaltyDrinks })),
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}