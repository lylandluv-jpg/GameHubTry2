import { JUST_ONE_WORDS } from './words';
import {
  JustOneClue,
  JustOneConfig,
  JustOneGameState,
  JustOneLogEntry,
  JustOneNamedClue,
  JustOnePhase,
  JustOnePlayer,
  JustOnePublicView,
  JustOneStoredConfig,
  SecretWord
} from './JustOneTypes';
import {
  defaultRng,
  isOneWord,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  normalizeWord,
  settleClues,
  shuffle,
  wordsFor
} from './JustOneUtils';

const WORD_VISIBLE = new Set<JustOnePhase>(['CLUE', 'WIPE', 'ROUND_RESULT']);
const SETTLED_VISIBLE = new Set<JustOnePhase>(['WIPE', 'ROUND_RESULT']);

function assertConfig(config: JustOneConfig): {
  stored: JustOneStoredConfig;
  rng: () => number;
  catalog: SecretWord[];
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

  const catalog = wordsFor(config.words ?? JUST_ONE_WORDS);
  if (catalog.length === 0) {
    throw new Error('No secret words are available');
  }

  return {
    stored: { players, totalRounds: config.totalRounds },
    rng: config.rng ?? defaultRng,
    catalog
  };
}

function assertPhase(state: JustOneGameState, phase: JustOnePhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: JustOneGameState, playerId: string): JustOnePlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function wordById(catalog: readonly SecretWord[], id: string): SecretWord {
  const word = catalog.find(item => item.id === id);
  if (!word) {
    throw new Error('Secret word is missing from the deck');
  }
  return word;
}

function drawWord(state: JustOneGameState): {
  word: SecretWord;
  deck: string[];
  usedWordIds: string[];
  recycled: boolean;
} {
  let deck = state.deck;
  let usedWordIds = state.usedWordIds;
  let recycled = false;
  if (deck.length === 0) {
    const pool = state.catalog.map(word => word.id);
    const unused = pool.filter(id => !usedWordIds.includes(id));
    if (unused.length === 0) {
      deck = shuffle(pool, state.rng);
      usedWordIds = [];
      recycled = true;
    } else {
      deck = shuffle(unused, state.rng);
    }
  }
  const [next, ...rest] = deck;
  return {
    word: wordById(state.catalog, next),
    deck: rest,
    usedWordIds: [...usedWordIds, next],
    recycled
  };
}

function beginRound(state: JustOneGameState): JustOneGameState {
  const draw = drawWord(state);
  const guesser = state.players[(state.currentRound - 1) % state.players.length];
  const start = state.players.findIndex(player => player.id === guesser.id);
  const clueOrder = [
    ...state.players.slice(start + 1),
    ...state.players.slice(0, start)
  ].map(player => player.id);

  return {
    ...state,
    phase: 'CLUE_HANDOFF',
    clueIndex: 0,
    guesserId: guesser.id,
    clueOrder,
    word: draw.word,
    clues: [],
    guess: null,
    correct: null,
    deck: draw.deck,
    usedWordIds: draw.usedWordIds,
    recycledDeck: state.recycledDeck || draw.recycled
  };
}

function namedClues(
  state: JustOneGameState,
  outcome: 'kept' | 'duplicate' | 'too_close'
): JustOneNamedClue[] {
  return state.clues
    .filter(clue => clue.outcome === outcome)
    .map(clue => ({
      playerName: playerById(state, clue.playerId).name,
      text: clue.text,
      reason: outcome
    }));
}

function finishGuess(state: JustOneGameState, guess: string | null, correct: boolean): JustOneGameState {
  const entry: JustOneLogEntry = {
    word: state.word.text,
    guesserName: playerById(state, state.guesserId).name,
    correct
  };
  return {
    ...state,
    players: state.players.map(player => (
      correct && player.id === state.guesserId
        ? { ...player, solves: player.solves + 1 }
        : player
    )),
    guess,
    correct,
    score: state.score + (correct ? 1 : 0),
    phase: 'ROUND_RESULT',
    log: [...state.log, entry]
  };
}

export function createGame(config: JustOneConfig): JustOneGameState {
  const checked = assertConfig(config);
  const shell: JustOneGameState = {
    players: checked.stored.players.map(player => ({ ...player, solves: 0 })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'CLUE_HANDOFF',
    clueIndex: 0,
    guesserId: '',
    clueOrder: [],
    word: checked.catalog[0],
    clues: [],
    guess: null,
    correct: null,
    score: 0,
    deck: shuffle(checked.catalog.map(word => word.id), checked.rng),
    usedWordIds: [],
    recycledDeck: false,
    log: [],
    catalog: checked.catalog,
    config: checked.stored,
    rng: checked.rng
  };
  return beginRound(shell);
}

export function confirmHandoff(state: JustOneGameState): JustOneGameState {
  if (state.phase === 'CLUE_HANDOFF') {
    return { ...state, phase: 'CLUE' };
  }
  if (state.phase === 'GUESS_HANDOFF') {
    return { ...state, phase: 'GUESS' };
  }
  throw new Error('Nobody is waiting for the phone');
}

export function submitClue(state: JustOneGameState, raw: string): JustOneGameState {
  assertPhase(state, 'CLUE');
  const text = raw.trim();
  if (!isOneWord(text)) {
    throw new Error('Enter a single word.');
  }
  const clue: JustOneClue = {
    playerId: state.clueOrder[state.clueIndex],
    text,
    normalized: normalizeWord(text),
    outcome: 'pending'
  };
  const clues = [...state.clues, clue];
  if (state.clueIndex < state.clueOrder.length - 1) {
    return {
      ...state,
      clues,
      clueIndex: state.clueIndex + 1,
      phase: 'CLUE_HANDOFF'
    };
  }
  return {
    ...state,
    clues: settleClues(clues, state.word.text),
    phase: 'WIPE'
  };
}

export function revealToGuesser(state: JustOneGameState): JustOneGameState {
  assertPhase(state, 'WIPE');
  return { ...state, phase: 'GUESS_HANDOFF' };
}

export function submitGuess(state: JustOneGameState, raw: string): JustOneGameState {
  assertPhase(state, 'GUESS');
  const text = raw.trim();
  if (!isOneWord(text)) {
    throw new Error('Guess a single word.');
  }
  const correct = normalizeWord(text) === normalizeWord(state.word.text);
  return finishGuess(state, text, correct);
}

export function passGuess(state: JustOneGameState): JustOneGameState {
  assertPhase(state, 'GUESS');
  return finishGuess(state, null, false);
}

export function nextRound(state: JustOneGameState): JustOneGameState {
  assertPhase(state, 'ROUND_RESULT');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return beginRound({ ...state, currentRound: state.currentRound + 1 });
}

export function resetGame(state: JustOneGameState): JustOneGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    words: state.catalog
  });
}

export function publicView(state: JustOneGameState): JustOnePublicView {
  const activeId = state.phase === 'CLUE_HANDOFF' || state.phase === 'CLUE'
    ? state.clueOrder[state.clueIndex]
    : state.phase === 'GUESS_HANDOFF' || state.phase === 'GUESS'
      ? state.guesserId
      : null;
  const active = activeId ? playerById(state, activeId) : null;
  const kept = namedClues(state, 'kept');
  const removed = [...namedClues(state, 'duplicate'), ...namedClues(state, 'too_close')];

  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    score: state.score,
    activePlayer: active ? { id: active.id, name: active.name } : null,
    guesserName: state.guesserId ? playerById(state, state.guesserId).name : '',
    clueNumber: Math.min(state.clueIndex + 1, state.clueOrder.length),
    clueCount: state.clueOrder.length,
    secretWord: WORD_VISIBLE.has(state.phase) ? state.word.text : null,
    guesserClues: state.phase === 'GUESS' ? kept.map(clue => clue.text) : null,
    kept: SETTLED_VISIBLE.has(state.phase) ? kept : null,
    removed: SETTLED_VISIBLE.has(state.phase) ? removed : null,
    guess: state.phase === 'ROUND_RESULT' || state.phase === 'GAME_OVER' ? state.guess : null,
    correct: state.phase === 'ROUND_RESULT' || state.phase === 'GAME_OVER' ? state.correct : null,
    log: state.phase === 'GAME_OVER' ? state.log : null,
    solves: state.players.map(player => ({ name: player.name, solves: player.solves }))
  };
}
