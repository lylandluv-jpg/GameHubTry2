import { DATE_IDEAS } from './dates';
import {
  DateIdea,
  PublicDate,
  RedFlagConfig,
  RedFlagGameState,
  RedFlagLeaderboardEntry,
  RedFlagPlayer,
  RedFlagPublicView,
  RedFlagStoredConfig
} from './RedFlagTypes';
import {
  CHARACTER_LIMIT,
  cleanFlag,
  defaultRng,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  shuffle
} from './RedFlagUtils';

function assertConfig(config: RedFlagConfig): {
  stored: RedFlagStoredConfig;
  rng: () => number;
  catalog: DateIdea[];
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
  const catalog = config.dates ?? DATE_IDEAS;
  if (catalog.length < 2) {
    throw new Error('The deck needs at least two date ideas');
  }
  return {
    stored: { players, totalRounds: config.totalRounds },
    rng: config.rng ?? defaultRng,
    catalog
  };
}

function createPlayer(player: { id: string; name: string }): RedFlagPlayer {
  return { id: player.id, name: player.name, score: 0 };
}

function requirePhase(state: RedFlagGameState, phase: RedFlagGameState['phase']): void {
  if (state.phase !== phase) {
    throw new Error(`Cannot do that during ${state.phase}`);
  }
}

function dateById(catalog: readonly DateIdea[], id: string): DateIdea {
  const date = catalog.find(item => item.id === id);
  if (!date) {
    throw new Error('Date is missing from the deck');
  }
  return date;
}

function nameOf(state: RedFlagGameState, playerId: string): string {
  return state.players.find(player => player.id === playerId)?.name ?? 'Player';
}

function deal(state: RedFlagGameState): Pick<RedFlagGameState, 'dates' | 'deck' | 'usedDateIds' | 'recycledDeck'> {
  let deck = state.deck;
  let usedDateIds = state.usedDateIds;
  let recycledDeck = state.recycledDeck;
  if (deck.length < 2) {
    deck = shuffle(state.catalog.map(item => item.id), state.rng);
    usedDateIds = [];
    recycledDeck = state.usedDateIds.length > 0;
  }
  const [firstId, secondId, ...rest] = deck;
  return {
    dates: [dateById(state.catalog, firstId), dateById(state.catalog, secondId)],
    deck: rest,
    usedDateIds: [...usedDateIds, firstId, secondId],
    recycledDeck
  };
}

function openRound(state: RedFlagGameState, round: number): RedFlagGameState {
  return {
    ...state,
    ...deal(state),
    currentRound: round,
    writerIndex: 0,
    voterIndex: 0,
    flags: [],
    ballots: [],
    chosenDateId: null,
    phase: 'DATES'
  };
}

export function createGame(config: RedFlagConfig): RedFlagGameState {
  const valid = assertConfig(config);
  const seeded: RedFlagGameState = {
    players: valid.stored.players.map(createPlayer),
    currentRound: 1,
    totalRounds: valid.stored.totalRounds,
    phase: 'DATES',
    dates: [],
    writerIndex: 0,
    voterIndex: 0,
    flags: [],
    ballots: [],
    chosenDateId: null,
    deck: shuffle(valid.catalog.map(item => item.id), valid.rng),
    usedDateIds: [],
    recycledDeck: false,
    catalog: valid.catalog,
    config: valid.stored,
    rng: valid.rng
  };
  return openRound(seeded, 1);
}

export function resetGame(state: RedFlagGameState): RedFlagGameState {
  return createGame({
    ...state.config,
    rng: state.rng,
    dates: state.catalog
  });
}

export function beginWriting(state: RedFlagGameState): RedFlagGameState {
  requirePhase(state, 'DATES');
  return { ...state, writerIndex: 0, flags: [], phase: 'WRITE_HANDOFF' };
}

export function confirmHandoff(state: RedFlagGameState): RedFlagGameState {
  if (state.phase === 'WRITE_HANDOFF') {
    return { ...state, phase: 'WRITE' };
  }
  if (state.phase === 'VOTE_HANDOFF') {
    return { ...state, phase: 'VOTE' };
  }
  throw new Error(`Cannot do that during ${state.phase}`);
}

export function submitFlag(state: RedFlagGameState, raw: string, dateId: string): RedFlagGameState {
  requirePhase(state, 'WRITE');
  const text = cleanFlag(raw);
  if (!text) {
    throw new Error('Write a dealbreaker first');
  }
  if (text.length > CHARACTER_LIMIT) {
    throw new Error(`Keep it under ${CHARACTER_LIMIT} characters`);
  }
  if (!state.dates.some(date => date.id === dateId)) {
    throw new Error('Attach it to one of the two dates');
  }
  const player = state.players[state.writerIndex];
  if (!player) {
    throw new Error('No player is waiting');
  }
  const flags = [...state.flags, { id: `flag-${player.id}`, playerId: player.id, dateId, text }];
  if (state.writerIndex + 1 < state.players.length) {
    return {
      ...state,
      flags,
      writerIndex: state.writerIndex + 1,
      phase: 'WRITE_HANDOFF'
    };
  }
  return {
    ...state,
    flags: shuffle(flags, state.rng),
    voterIndex: 0,
    ballots: [],
    phase: 'VOTE_HANDOFF'
  };
}

export function castVote(state: RedFlagGameState, dateId: string): RedFlagGameState {
  requirePhase(state, 'VOTE');
  if (!state.dates.some(date => date.id === dateId)) {
    throw new Error('Pick one of the two dates');
  }
  const voter = state.players[state.voterIndex];
  if (!voter) {
    throw new Error('No voter is waiting');
  }
  const ballots = [...state.ballots, { voterId: voter.id, dateId }];
  if (state.voterIndex + 1 < state.players.length) {
    return {
      ...state,
      ballots,
      voterIndex: state.voterIndex + 1,
      phase: 'VOTE_HANDOFF'
    };
  }
  const tally = state.dates.map(date => ({
    id: date.id,
    votes: ballots.filter(ballot => ballot.dateId === date.id).length
  }));
  const [left, right] = tally;
  const chosenDateId = left.votes === right.votes ? null : (left.votes > right.votes ? left.id : right.id);
  return {
    ...state,
    ballots,
    chosenDateId,
    players: state.players.map(player => {
      const flag = state.flags.find(item => item.playerId === player.id);
      const scored = chosenDateId !== null && flag?.dateId === chosenDateId;
      return { ...player, score: player.score + (scored ? 1 : 0) };
    }),
    phase: 'RESULT'
  };
}

export function nextRound(state: RedFlagGameState): RedFlagGameState {
  requirePhase(state, 'RESULT');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return openRound(state, state.currentRound + 1);
}

export function getLeaderboard(state: RedFlagGameState): RedFlagLeaderboardEntry[] {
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

export function getWinners(state: RedFlagGameState): RedFlagLeaderboardEntry[] {
  const board = getLeaderboard(state);
  const top = board[0]?.score ?? 0;
  return board.filter(entry => entry.score === top);
}

function showFlags(phase: RedFlagGameState['phase']): boolean {
  return phase === 'VOTE' || phase === 'RESULT' || phase === 'GAME_OVER';
}

function visibleDates(state: RedFlagGameState): PublicDate[] {
  const reveal = state.phase === 'RESULT' || state.phase === 'GAME_OVER';
  const visible = showFlags(state.phase);
  return state.dates.map(date => ({
    id: date.id,
    text: date.text,
    flags: visible
      ? state.flags.filter(flag => flag.dateId === date.id).map(flag => ({
        id: flag.id,
        text: flag.text,
        authorName: reveal ? nameOf(state, flag.playerId) : null
      }))
      : [],
    votes: reveal ? state.ballots.filter(ballot => ballot.dateId === date.id).length : null,
    chosen: reveal && state.chosenDateId === date.id
  }));
}

function activePlayer(state: RedFlagGameState): { id: string; name: string } | null {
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

export function publicView(state: RedFlagGameState): RedFlagPublicView {
  const winners = getWinners(state);
  const reveal = state.phase === 'RESULT' || state.phase === 'GAME_OVER';
  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    dates: visibleDates(state),
    activePlayer: activePlayer(state),
    characterLimit: CHARACTER_LIMIT,
    tied: reveal && state.chosenDateId === null,
    leaderboard: getLeaderboard(state),
    winners,
    anyoneScored: winners.some(winner => winner.score > 0)
  };
}
