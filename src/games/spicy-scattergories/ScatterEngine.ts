import { SCATTER_CATEGORIES, SCATTER_LETTERS } from './categories';
import {
  ScatterAnswer,
  ScatterCard,
  ScatterCategory,
  ScatterConfig,
  ScatterGameState,
  ScatterLogEntry,
  ScatterOutcome,
  ScatterPhase,
  ScatterPlayer,
  ScatterPublicView,
  ScatterStoredConfig
} from './ScatterTypes';
import {
  SCATTER_SECONDS,
  categoriesFor,
  defaultRng,
  lettersFor,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  normalizeAnswer,
  shuffle
} from './ScatterUtils';

function assertConfig(config: ScatterConfig): {
  stored: ScatterStoredConfig;
  rng: () => number;
  categories: ScatterCategory[];
  letters: string[];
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
    categories: categoriesFor(config.categories ?? SCATTER_CATEGORIES),
    letters: lettersFor(config.letters ?? SCATTER_LETTERS)
  };
}

function assertPhase(state: ScatterGameState, phase: ScatterPhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: ScatterGameState, playerId: string): ScatterPlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function categoryById(categories: readonly ScatterCategory[], id: string): ScatterCategory {
  const category = categories.find(item => item.id === id);
  if (!category) {
    throw new Error('Category is missing from the deck');
  }
  return category;
}

function drawId(
  deck: string[],
  used: string[],
  pool: string[],
  rng: () => number
): { id: string; deck: string[]; used: string[]; recycled: boolean } {
  let nextDeck = deck;
  let nextUsed = used;
  let recycled = false;
  if (nextDeck.length === 0) {
    const remaining = pool.filter(id => !nextUsed.includes(id));
    if (remaining.length === 0) {
      nextDeck = shuffle(pool, rng);
      nextUsed = [];
      recycled = true;
    } else {
      nextDeck = shuffle(remaining, rng);
    }
  }
  const [id, ...rest] = nextDeck;
  return { id, deck: rest, used: [...nextUsed, id], recycled };
}

function beginRound(state: ScatterGameState): ScatterGameState {
  const categoryDraw = drawId(state.categoryDeck, state.usedCategoryIds, state.categories.map(item => item.id), state.rng);
  const letterDraw = drawId(state.letterDeck, state.usedLetters, state.letters, state.rng);
  const card: ScatterCard = { letter: letterDraw.id, categoryId: categoryDraw.id };
  return {
    ...state,
    phase: 'CARD',
    card,
    answerIndex: 0,
    answers: [],
    categoryDeck: categoryDraw.deck,
    letterDeck: letterDraw.deck,
    usedCategoryIds: categoryDraw.used,
    usedLetters: letterDraw.used,
    recycledDeck: state.recycledDeck || categoryDraw.recycled || letterDraw.recycled
  };
}

function scoreAnswers(state: ScatterGameState, answers: ScatterAnswer[]): ScatterAnswer[] {
  const counts = new Map<string, number>();
  answers.forEach(answer => {
    if (answer.outcome === 'invalid') {
      return;
    }
    counts.set(answer.normalized, (counts.get(answer.normalized) ?? 0) + 1);
  });
  return answers.map(answer => {
    if (answer.outcome === 'invalid') {
      return answer;
    }
    const outcome: ScatterOutcome = (counts.get(answer.normalized) ?? 0) > 1 ? 'duplicate' : 'unique';
    return { ...answer, outcome };
  });
}

function applyScores(state: ScatterGameState, answers: ScatterAnswer[]): ScatterPlayer[] {
  return state.players.map(player => {
    const answer = answers.find(item => item.playerId === player.id);
    if (!answer || answer.outcome === 'invalid' || answer.outcome === 'duplicate') {
      return { ...player, drinks: player.drinks + 1 };
    }
    return { ...player, points: player.points + 1 };
  });
}

export function createGame(config: ScatterConfig): ScatterGameState {
  const checked = assertConfig(config);
  const shell: ScatterGameState = {
    players: checked.stored.players.map(player => ({ ...player, points: 0, drinks: 0 })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'CARD',
    card: { letter: checked.letters[0], categoryId: checked.categories[0].id },
    answerIndex: 0,
    answers: [],
    categoryDeck: shuffle(checked.categories.map(item => item.id), checked.rng),
    letterDeck: shuffle(checked.letters, checked.rng),
    usedCategoryIds: [],
    usedLetters: [],
    recycledDeck: false,
    log: [],
    categories: checked.categories,
    letters: checked.letters,
    config: checked.stored,
    rng: checked.rng
  };
  return beginRound(shell);
}

export function beginAnswers(state: ScatterGameState): ScatterGameState {
  assertPhase(state, 'CARD');
  return { ...state, phase: 'COVER', answerIndex: 0, answers: [] };
}

export function lockAnswer(state: ScatterGameState, raw: string): ScatterGameState {
  assertPhase(state, 'ANSWER');
  const player = state.players[state.answerIndex];
  const normalized = normalizeAnswer(raw);
  const valid = normalized.length > 0 && normalized.startsWith(state.card.letter.toLowerCase());
  const answers = [
    ...state.answers,
    {
      playerId: player.id,
      raw: raw.trim(),
      normalized,
      outcome: valid ? 'unique' as const : 'invalid' as const
    }
  ];
  const answerIndex = state.answerIndex + 1;
  if (answerIndex < state.players.length) {
    return { ...state, answers, answerIndex, phase: 'COVER' };
  }
  const scored = scoreAnswers(state, answers);
  return {
    ...state,
    answers: scored,
    answerIndex,
    players: applyScores(state, scored),
    phase: 'SCORE'
  };
}

export function confirmPass(state: ScatterGameState): ScatterGameState {
  assertPhase(state, 'COVER');
  return { ...state, phase: 'ANSWER' };
}

export function advance(state: ScatterGameState): ScatterGameState {
  assertPhase(state, 'SCORE');
  const category = categoryById(state.categories, state.card.categoryId);
  const entry: ScatterLogEntry = {
    round: state.currentRound,
    letter: state.card.letter,
    category: category.text,
    uniques: state.answers.filter(answer => answer.outcome === 'unique').length,
    duplicates: state.answers.filter(answer => answer.outcome === 'duplicate').length
  };
  const logged = { ...state, log: [...state.log, entry] };
  if (state.currentRound >= state.totalRounds) {
    return { ...logged, phase: 'GAME_OVER' };
  }
  return beginRound({ ...logged, currentRound: state.currentRound + 1 });
}

export function resetGame(state: ScatterGameState): ScatterGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    categories: state.categories,
    letters: state.letters
  });
}

export function publicView(state: ScatterGameState): ScatterPublicView {
  const answering = state.phase === 'ANSWER' || state.phase === 'COVER';
  const thinker = answering ? state.players[Math.min(state.answerIndex, state.players.length - 1)] : null;
  const category = categoryById(state.categories, state.card.categoryId);
  const showCard = state.phase !== 'GAME_OVER';
  const showRows = state.phase === 'SCORE';
  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    letter: showCard ? state.card.letter : null,
    category: showCard ? category.text : null,
    thinkerName: state.phase === 'ANSWER' || state.phase === 'COVER' ? thinker?.name ?? null : null,
    seconds: SCATTER_SECONDS,
    rows: showRows
      ? state.answers.map(answer => ({
        name: playerById(state, answer.playerId).name,
        answer: answer.raw.length > 0 ? answer.raw : '—',
        outcome: answer.outcome
      }))
      : [],
    seats: state.players.map(player => ({
      id: player.id,
      name: player.name,
      points: player.points,
      drinks: player.drinks
    })),
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}
