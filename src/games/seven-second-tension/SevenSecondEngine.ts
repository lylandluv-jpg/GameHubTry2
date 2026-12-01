import { TENSION_CHALLENGES } from './challenges';
import {
  SevenSecondConfig,
  SevenSecondGameState,
  SevenSecondPublicView,
  SevenSecondStoredConfig,
  TensionChallenge,
  TensionLogEntry,
  TensionPlayer,
  TensionVerdict,
  SevenSecondPhase
} from './SevenSecondTypes';
import {
  TENSION_SECONDS,
  challengesFor,
  defaultRng,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  shuffle
} from './SevenSecondUtils';

function assertConfig(config: SevenSecondConfig): {
  stored: SevenSecondStoredConfig;
  rng: () => number;
  catalog: TensionChallenge[];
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
    catalog: challengesFor(config.challenges ?? TENSION_CHALLENGES)
  };
}

function assertPhase(state: SevenSecondGameState, phase: SevenSecondPhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: SevenSecondGameState, playerId: string): TensionPlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function challengeById(catalog: readonly TensionChallenge[], id: string): TensionChallenge {
  const challenge = catalog.find(item => item.id === id);
  if (!challenge) {
    throw new Error('Challenge is missing from the deck');
  }
  return challenge;
}

function drawChallenge(state: SevenSecondGameState): {
  challenge: TensionChallenge;
  deck: string[];
  usedChallengeIds: string[];
  recycled: boolean;
} {
  let deck = state.deck;
  let usedChallengeIds = state.usedChallengeIds;
  let recycled = false;
  if (deck.length === 0) {
    const pool = state.catalog.map(item => item.id);
    const unused = pool.filter(id => !usedChallengeIds.includes(id));
    if (unused.length === 0) {
      deck = shuffle(pool, state.rng);
      usedChallengeIds = [];
      recycled = true;
    } else {
      deck = shuffle(unused, state.rng);
    }
  }
  const [next, ...rest] = deck;
  return {
    challenge: challengeById(state.catalog, next),
    deck: rest,
    usedChallengeIds: [...usedChallengeIds, next],
    recycled
  };
}

function pairFor(players: readonly { id: string }[], round: number): [string, string] {
  const count = players.length;
  return [players[(round - 1) % count].id, players[round % count].id];
}

function beginRound(state: SevenSecondGameState): SevenSecondGameState {
  const pair = pairFor(state.players, state.currentRound);
  const draw = drawChallenge(state);
  return {
    ...state,
    phase: 'BRIEF',
    pair,
    challenge: draw.challenge,
    voterIds: state.players.filter(player => !pair.includes(player.id)).map(player => player.id),
    voterIndex: 0,
    votes: {},
    passed: null,
    deck: draw.deck,
    usedChallengeIds: draw.usedChallengeIds,
    recycledDeck: state.recycledDeck || draw.recycled
  };
}

function closeRound(state: SevenSecondGameState): SevenSecondGameState {
  const verdicts = state.voterIds.map(id => state.votes[id]);
  const passVotes = verdicts.filter(vote => vote === 'pass').length;
  const failVotes = verdicts.length - passVotes;
  const passed = passVotes > failVotes;
  const players = state.players.map(player => {
    if (!state.pair.includes(player.id)) {
      return player;
    }
    if (passed) {
      return { ...player, points: player.points + 1 };
    }
    return { ...player, drinks: player.drinks + 1 };
  });
  const entry: TensionLogEntry = {
    round: state.currentRound,
    pair: [playerById(state, state.pair[0]).name, playerById(state, state.pair[1]).name],
    challenge: state.challenge.text,
    passed,
    passVotes,
    failVotes
  };
  return { ...state, players, passed, phase: 'RESULT', log: [...state.log, entry] };
}

export function createGame(config: SevenSecondConfig): SevenSecondGameState {
  const checked = assertConfig(config);
  const shell: SevenSecondGameState = {
    players: checked.stored.players.map(player => ({ ...player, points: 0, drinks: 0 })),
    currentRound: 1,
    totalRounds: checked.stored.totalRounds,
    phase: 'BRIEF',
    pair: ['', ''],
    challenge: checked.catalog[0],
    voterIds: [],
    voterIndex: 0,
    votes: {},
    passed: null,
    deck: shuffle(checked.catalog.map(item => item.id), checked.rng),
    usedChallengeIds: [],
    recycledDeck: false,
    log: [],
    catalog: checked.catalog,
    config: checked.stored,
    rng: checked.rng
  };
  return beginRound(shell);
}

export function startTimer(state: SevenSecondGameState): SevenSecondGameState {
  assertPhase(state, 'BRIEF');
  return { ...state, phase: 'TIMER' };
}

export function finishTimer(state: SevenSecondGameState): SevenSecondGameState {
  assertPhase(state, 'TIMER');
  return { ...state, phase: 'VOTE' };
}

export function castVote(
  state: SevenSecondGameState,
  playerId: string,
  verdict: TensionVerdict
): SevenSecondGameState {
  assertPhase(state, 'VOTE');
  const expected = state.voterIds[state.voterIndex];
  if (playerId.trim() !== expected) {
    throw new Error('Wait for the current voter');
  }
  if (verdict !== 'pass' && verdict !== 'fail') {
    throw new Error('Vote pass or fail');
  }
  const votes = { ...state.votes, [expected]: verdict };
  const voterIndex = state.voterIndex + 1;
  const next = { ...state, votes, voterIndex };
  if (voterIndex < state.voterIds.length) {
    return next;
  }
  return closeRound(next);
}

export function advance(state: SevenSecondGameState): SevenSecondGameState {
  assertPhase(state, 'RESULT');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return beginRound({ ...state, currentRound: state.currentRound + 1 });
}

export function resetGame(state: SevenSecondGameState): SevenSecondGameState {
  return createGame({
    players: state.config.players,
    totalRounds: state.config.totalRounds,
    rng: state.rng,
    challenges: state.catalog
  });
}

export function publicView(state: SevenSecondGameState): SevenSecondPublicView {
  const showPair = state.phase !== 'GAME_OVER' && state.pair[0] !== '';
  const voterId = state.phase === 'VOTE' ? state.voterIds[state.voterIndex] : null;
  const logged = state.log[state.log.length - 1];
  const showResult = state.phase === 'RESULT' || state.phase === 'GAME_OVER';
  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    seconds: TENSION_SECONDS,
    pairNames: showPair
      ? [playerById(state, state.pair[0]).name, playerById(state, state.pair[1]).name]
      : null,
    challenge: state.phase === 'GAME_OVER' ? null : state.challenge.text,
    voterName: voterId ? playerById(state, voterId).name : null,
    passVotes: showResult ? logged?.passVotes ?? 0 : 0,
    failVotes: showResult ? logged?.failVotes ?? 0 : 0,
    passed: state.phase === 'RESULT' ? state.passed : null,
    seats: state.players.map(player => ({
      id: player.id,
      name: player.name,
      points: player.points,
      drinks: player.drinks
    })),
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}
