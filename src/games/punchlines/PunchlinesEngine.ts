import { PUNCHLINE_PROMPTS } from './prompts';
import {
  PunchlinePrompt,
  PunchlinePublicAnswer,
  PunchlinesConfig,
  PunchlinesGameState,
  PunchlinesLeaderboardEntry,
  PunchlinesPlayer,
  PunchlinesPublicView,
  PunchlinesStoredConfig
} from './PunchlinesTypes';
import {
  CHARACTER_LIMIT,
  cleanAnswer,
  defaultRng,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  shuffle
} from './PunchlinesUtils';

function assertConfig(config: PunchlinesConfig): {
  stored: PunchlinesStoredConfig;
  rng: () => number;
  catalog: PunchlinePrompt[];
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
  const catalog = config.prompts ?? PUNCHLINE_PROMPTS;
  if (catalog.length === 0) {
    throw new Error('The prompt deck is empty');
  }
  return {
    stored: { players, totalRounds: config.totalRounds },
    rng: config.rng ?? defaultRng,
    catalog
  };
}

function createPlayer(player: { id: string; name: string }): PunchlinesPlayer {
  return { id: player.id, name: player.name, score: 0 };
}

function requirePhase(state: PunchlinesGameState, phase: PunchlinesPhaseSafe): void {
  if (state.phase !== phase) {
    throw new Error(`Cannot do that during ${state.phase}`);
  }
}

type PunchlinesPhaseSafe = PunchlinesGameState['phase'];

function promptById(catalog: readonly PunchlinePrompt[], id: string): PunchlinePrompt {
  const prompt = catalog.find(item => item.id === id);
  if (!prompt) {
    throw new Error('Prompt is missing from the deck');
  }
  return prompt;
}

function nameOf(state: PunchlinesGameState, playerId: string): string {
  return state.players.find(player => player.id === playerId)?.name ?? 'Player';
}

function drawPrompt(state: PunchlinesGameState): PunchlinesGameState {
  let deck = state.deck;
  let usedPromptIds = state.usedPromptIds;
  let recycledDeck = state.recycledDeck;
  if (deck.length === 0) {
    deck = shuffle(state.catalog.map(item => item.id), state.rng);
    usedPromptIds = [];
    recycledDeck = state.usedPromptIds.length > 0;
  }
  const [nextId, ...rest] = deck;
  return {
    ...state,
    prompt: promptById(state.catalog, nextId),
    deck: rest,
    usedPromptIds: [...usedPromptIds, nextId],
    recycledDeck,
    writerIndex: 0,
    voterIndex: 0,
    entries: [],
    ballots: [],
    phase: 'PROMPT'
  };
}

function votesFor(state: PunchlinesGameState, answerId: string): number {
  return state.ballots.filter(ballot => ballot.answerId === answerId).length;
}

export function createGame(config: PunchlinesConfig): PunchlinesGameState {
  const valid = assertConfig(config);
  const seeded: PunchlinesGameState = {
    players: valid.stored.players.map(createPlayer),
    currentRound: 1,
    totalRounds: valid.stored.totalRounds,
    phase: 'PROMPT',
    prompt: null,
    writerIndex: 0,
    voterIndex: 0,
    entries: [],
    ballots: [],
    deck: [],
    usedPromptIds: [],
    recycledDeck: false,
    catalog: valid.catalog,
    config: valid.stored,
    rng: valid.rng
  };
  return drawPrompt({
    ...seeded,
    deck: shuffle(seeded.catalog.map(item => item.id), seeded.rng)
  });
}

export function resetGame(state: PunchlinesGameState): PunchlinesGameState {
  return createGame({
    ...state.config,
    rng: state.rng,
    prompts: state.catalog
  });
}

export function beginWriting(state: PunchlinesGameState): PunchlinesGameState {
  requirePhase(state, 'PROMPT');
  return { ...state, writerIndex: 0, entries: [], phase: 'WRITE_HANDOFF' };
}

export function confirmHandoff(state: PunchlinesGameState): PunchlinesGameState {
  if (state.phase === 'WRITE_HANDOFF') {
    return { ...state, phase: 'WRITE' };
  }
  if (state.phase === 'VOTE_HANDOFF') {
    return { ...state, phase: 'VOTE' };
  }
  throw new Error(`Cannot do that during ${state.phase}`);
}

export function submitAnswer(state: PunchlinesGameState, raw: string): PunchlinesGameState {
  requirePhase(state, 'WRITE');
  const text = cleanAnswer(raw);
  if (!text) {
    throw new Error('Write an answer first');
  }
  if (text.length > CHARACTER_LIMIT) {
    throw new Error(`Keep it under ${CHARACTER_LIMIT} characters`);
  }
  const player = state.players[state.writerIndex];
  if (!player) {
    throw new Error('No writer is waiting');
  }
  const entries = [...state.entries, { id: `ans-${player.id}`, playerId: player.id, text }];
  if (state.writerIndex + 1 < state.players.length) {
    return {
      ...state,
      entries,
      writerIndex: state.writerIndex + 1,
      phase: 'WRITE_HANDOFF'
    };
  }
  return {
    ...state,
    entries: shuffle(entries, state.rng),
    phase: 'READ'
  };
}

export function startVoting(state: PunchlinesGameState): PunchlinesGameState {
  requirePhase(state, 'READ');
  return { ...state, voterIndex: 0, ballots: [], phase: 'VOTE_HANDOFF' };
}

export function castVote(state: PunchlinesGameState, answerId: string): PunchlinesGameState {
  requirePhase(state, 'VOTE');
  const voter = state.players[state.voterIndex];
  if (!voter) {
    throw new Error('No voter is waiting');
  }
  const answer = state.entries.find(entry => entry.id === answerId);
  if (!answer) {
    throw new Error('That answer is not on the card');
  }
  if (answer.playerId === voter.id) {
    throw new Error('You cannot vote for your own answer');
  }
  const ballots = [...state.ballots, { voterId: voter.id, answerId }];
  if (state.voterIndex + 1 < state.players.length) {
    return {
      ...state,
      ballots,
      voterIndex: state.voterIndex + 1,
      phase: 'VOTE_HANDOFF'
    };
  }
  return {
    ...state,
    ballots,
    players: state.players.map(player => {
      const entry = state.entries.find(item => item.playerId === player.id);
      const gained = entry ? ballots.filter(ballot => ballot.answerId === entry.id).length : 0;
      return { ...player, score: player.score + gained };
    }),
    phase: 'RESULT'
  };
}

export function nextRound(state: PunchlinesGameState): PunchlinesGameState {
  requirePhase(state, 'RESULT');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return drawPrompt({
    ...state,
    currentRound: state.currentRound + 1
  });
}

export function getLeaderboard(state: PunchlinesGameState): PunchlinesLeaderboardEntry[] {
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
    return { id: player.id, name: player.name, score: player.score, rank: lastRank };
  });
}

export function getWinners(state: PunchlinesGameState): PunchlinesLeaderboardEntry[] {
  const board = getLeaderboard(state);
  const top = board[0]?.score ?? 0;
  return board.filter(entry => entry.score === top);
}

function activePlayer(state: PunchlinesGameState): { id: string; name: string } | null {
  if (state.phase === 'WRITE_HANDOFF' || state.phase === 'WRITE') {
    const player = state.players[state.writerIndex];
    return player ? { id: player.id, name: player.name } : null;
  }
  if (state.phase === 'VOTE_HANDOFF' || state.phase === 'VOTE') {
    const player = state.players[state.voterIndex];
    return player ? { id: player.id, name: player.name } : null;
  }
  return null;
}

function visibleAnswers(state: PunchlinesGameState): PunchlinePublicAnswer[] {
  const revealAuthors = state.phase === 'RESULT' || state.phase === 'GAME_OVER';
  const showText = state.phase === 'READ' || state.phase === 'VOTE' || revealAuthors;
  if (!showText) {
    return [];
  }
  const voterId = state.phase === 'VOTE' ? state.players[state.voterIndex]?.id : null;
  return state.entries.map(entry => ({
    id: entry.id,
    text: entry.text,
    ownedByVoter: voterId !== null && entry.playerId === voterId,
    authorName: revealAuthors ? nameOf(state, entry.playerId) : null,
    votes: revealAuthors ? votesFor(state, entry.id) : null
  }));
}

export function publicView(state: PunchlinesGameState): PunchlinesPublicView {
  const winners = getWinners(state);
  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    prompt: state.prompt,
    activePlayer: activePlayer(state),
    answers: visibleAnswers(state),
    characterLimit: CHARACTER_LIMIT,
    leaderboard: getLeaderboard(state),
    winners,
    anyoneScored: winners.some(winner => winner.score > 0)
  };
}
