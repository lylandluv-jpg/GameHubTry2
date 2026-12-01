import { CHAIN_WORDS } from './words';
import {
  ChainConfig,
  ChainGameState,
  ChainLink,
  ChainLogEntry,
  ChainOutcome,
  ChainPhase,
  ChainPlayer,
  ChainPublicView,
  ChainStanding,
  ChainStoredConfig,
  ChainWord
} from './ChainTypes';
import {
  defaultRng,
  displayWord,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MAX_WORD_LENGTH,
  MAX_WORD_PARTS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  shuffle,
  TURN_LIMIT_MS,
  wordKey,
  wordsFor
} from './ChainUtils';

const CHAIN_VISIBLE = new Set<ChainPhase>(['TURN', 'ROUND_RESULT']);

function assertConfig(config: ChainConfig): {
  stored: ChainStoredConfig;
  rng: () => number;
  catalog: ChainWord[];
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
    catalog: wordsFor(config.words ?? CHAIN_WORDS)
  };
}

function assertPhase(state: ChainGameState, phase: ChainPhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: ChainGameState, playerId: string): ChainPlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function wordById(catalog: readonly ChainWord[], id: string): ChainWord {
  const word = catalog.find(item => item.id === id);
  if (!word) {
    throw new Error('Starter word is missing from the deck');
  }
  return word;
}

function drawWord(state: ChainGameState): {
  word: ChainWord;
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

function beginRound(state: ChainGameState): ChainGameState {
  const draw = drawWord(state);
  const starter: ChainLink = {
    word: draw.word.text,
    key: wordKey(draw.word.text),
    playerId: null
  };
  return {
    ...state,
    phase: 'TURN',
    starter: draw.word,
    links: [starter],
    activeIndex: (state.currentRound - 1) % state.players.length,
    outcome: null,
    loserId: null,
    failedWord: null,
    deck: draw.deck,
    usedWordIds: draw.usedWordIds,
    recycledDeck: state.recycledDeck || draw.recycled
  };
}

function standings(players: readonly ChainPlayer[]): ChainStanding[] {
  return [...players]
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name))
    .map(player => ({ name: player.name, score: player.score }));
}

function activePlayer(state: ChainGameState): ChainPlayer {
  return state.players[state.activeIndex];
}

function closeRound(
  state: ChainGameState,
  outcome: ChainOutcome,
  loserId: string,
  failedWord: string | null
): ChainGameState {
  const loser = playerById(state, loserId);
  const entry: ChainLogEntry = {
    round: state.currentRound,
    starter: state.starter.text,
    chain: state.links.filter(link => link.playerId).map(link => link.word),
    outcome,
    loserName: loser.name
  };
  return {
    ...state,
    phase: 'ROUND_RESULT',
    outcome,
    loserId,
    failedWord,
    players: state.players.map(player => (
      player.id === loserId ? player : { ...player, score: player.score + 1 }
    )),
    log: [...state.log, entry]
  };
}

function requireActive(state: ChainGameState, playerId: string): ChainPlayer {
  assertPhase(state, 'TURN');
  const player = playerById(state, playerId.trim());
  if (player.id !== activePlayer(state).id) {
    throw new Error(`It is ${activePlayer(state).name}'s turn`);
  }
  return player;
}

function acceptedWord(raw: string): { word: string; key: string } {
  const word = displayWord(raw);
  const key = wordKey(raw);
  if (key.length === 0) {
    throw new Error('Say a real word');
  }
  if (key.split(' ').length > MAX_WORD_PARTS || key.length > MAX_WORD_LENGTH) {
    throw new Error('Keep it to one short word');
  }
  return { word, key };
}

export function createGame(config: ChainConfig): ChainGameState {
  const checked = assertConfig(config);
  const shell: ChainGameState = {
    players: checked.stored.players.map(player => ({ ...player, score: 0 })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'TURN',
    starter: checked.catalog[0],
    links: [],
    activeIndex: 0,
    outcome: null,
    loserId: null,
    failedWord: null,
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

export function submitWord(state: ChainGameState, playerId: string, raw: string): ChainGameState {
  const player = requireActive(state, playerId);
  const next = acceptedWord(raw);
  if (state.links.some(link => link.key === next.key)) {
    return closeRound(state, 'repeat', player.id, next.word);
  }
  return {
    ...state,
    links: [...state.links, { word: next.word, key: next.key, playerId: player.id }],
    activeIndex: (state.activeIndex + 1) % state.players.length
  };
}

export function stall(state: ChainGameState, playerId: string): ChainGameState {
  const player = requireActive(state, playerId);
  return closeRound(state, 'stall', player.id, null);
}

export function advance(state: ChainGameState): ChainGameState {
  assertPhase(state, 'ROUND_RESULT');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return beginRound({ ...state, currentRound: state.currentRound + 1 });
}

export function resetGame(state: ChainGameState): ChainGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    words: state.catalog
  });
}

export function publicView(state: ChainGameState): ChainPublicView {
  const ranked = standings(state.players);
  const top = ranked[0]?.score ?? 0;
  const showChain = CHAIN_VISIBLE.has(state.phase);
  const current = state.phase === 'TURN' ? activePlayer(state) : null;
  const loser = state.loserId ? playerById(state, state.loserId) : null;

  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    limitMs: TURN_LIMIT_MS,
    starter: showChain ? state.starter.text : null,
    chain: showChain
      ? state.links.map(link => ({
        word: link.word,
        playerName: link.playerId ? playerById(state, link.playerId).name : null
      }))
      : [],
    lastWord: showChain ? state.links[state.links.length - 1]?.word ?? null : null,
    activePlayerId: current ? current.id : null,
    activePlayerName: current ? current.name : null,
    outcome: state.phase === 'ROUND_RESULT' || state.phase === 'GAME_OVER' ? state.outcome : null,
    loserName: (state.phase === 'ROUND_RESULT' || state.phase === 'GAME_OVER') && loser ? loser.name : null,
    failedWord: state.phase === 'ROUND_RESULT' ? state.failedWord : null,
    standings: ranked,
    winners: state.phase === 'GAME_OVER'
      ? ranked.filter(player => player.score === top && top > 0).map(player => player.name)
      : [],
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}
