import { HOT_TAKES } from './takes';
import {
  HotTake,
  HotTakesBallot,
  HotTakesConfig,
  HotTakesGameState,
  HotTakesHeat,
  HotTakesJudgment,
  HotTakesLeaderboardEntry,
  HotTakesPlayer,
  HotTakesPublicView,
  HotTakesSide,
  HotTakesSplit,
  HotTakesStoredConfig
} from './HotTakesTypes';
import {
  defaultRng,
  HEATS,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  shuffle,
  takesFor
} from './HotTakesUtils';

const REVEALED_PHASES = new Set(['SPLIT', 'DEFEND_HANDOFF', 'DEFEND', 'JUDGE_HANDOFF', 'JUDGE', 'ROUND_RESULT', 'GAME_OVER']);

function assertConfig(config: HotTakesConfig): {
  stored: HotTakesStoredConfig;
  rng: () => number;
  catalog: HotTake[];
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
  if (!config.heats || config.heats.length === 0) {
    throw new Error('Select at least one heat');
  }

  const heats = [...new Set(config.heats)];
  if (heats.some(heat => !HEATS.includes(heat))) {
    throw new Error('Unknown heat');
  }

  const catalog = config.takes ?? HOT_TAKES;
  if (takesFor(heats, catalog).length === 0) {
    throw new Error('No takes match the selected heat');
  }

  return {
    stored: { players, totalRounds: config.totalRounds, heats },
    rng: config.rng ?? defaultRng,
    catalog
  };
}

function createPlayer(player: { id: string; name: string }): HotTakesPlayer {
  return {
    id: player.id,
    name: player.name,
    score: 0,
    defenses: 0,
    defensesWon: 0
  };
}

function takeById(catalog: readonly HotTake[], id: string): HotTake {
  const take = catalog.find(item => item.id === id);
  if (!take) {
    throw new Error('Take is missing from the deck');
  }
  return take;
}

function freshDeck(state: Pick<HotTakesGameState, 'config' | 'catalog' | 'rng' | 'usedTakeIds'>): string[] {
  const pool = takesFor(state.config.heats, state.catalog).map(item => item.id);
  const unused = pool.filter(id => !state.usedTakeIds.includes(id));
  return shuffle(unused.length > 0 ? unused : pool, state.rng);
}

function blankRound(): Pick<
  HotTakesGameState,
  'voterIndex' | 'ballots' | 'split' | 'minoritySide' | 'defenderIds' | 'defenderIndex' | 'judgeIds' | 'judgeIndex' | 'judgments' | 'defenseLanded' | 'pointsAwarded'
> {
  return {
    voterIndex: 0,
    ballots: [],
    split: null,
    minoritySide: null,
    defenderIds: [],
    defenderIndex: 0,
    judgeIds: [],
    judgeIndex: 0,
    judgments: [],
    defenseLanded: null,
    pointsAwarded: []
  };
}

function drawTake(state: HotTakesGameState): HotTakesGameState {
  let deck = state.deck;
  let usedTakeIds = state.usedTakeIds;
  let recycledDeck = state.recycledDeck;
  if (deck.length === 0) {
    const refill = freshDeck({ ...state, usedTakeIds: [] });
    deck = refill;
    usedTakeIds = [];
    recycledDeck = true;
  }
  const [nextId, ...rest] = deck;
  return {
    ...state,
    ...blankRound(),
    take: takeById(state.catalog, nextId),
    deck: rest,
    usedTakeIds: [...usedTakeIds, nextId],
    recycledDeck,
    phase: 'REVEAL'
  };
}

function nameOf(state: HotTakesGameState, playerId: string): string {
  return state.players.find(player => player.id === playerId)?.name ?? 'Player';
}

function idsOnSide(ballots: HotTakesBallot[], players: HotTakesPlayer[], side: HotTakesSide): string[] {
  const chosen = new Set(ballots.filter(ballot => ballot.side === side).map(ballot => ballot.playerId));
  return players.filter(player => chosen.has(player.id)).map(player => player.id);
}

function applyTally(state: HotTakesGameState, ballots: HotTakesBallot[]): HotTakesGameState {
  const agreeIds = idsOnSide(ballots, state.players, 'AGREE');
  const disagreeIds = idsOnSide(ballots, state.players, 'DISAGREE');
  let split: HotTakesSplit;
  let minoritySide: HotTakesSide | null = null;
  let defenderIds: string[] = [];
  let judgeIds: string[] = [];

  if (agreeIds.length === disagreeIds.length) {
    split = 'DEADLOCK';
  } else if (agreeIds.length === 0 || disagreeIds.length === 0) {
    split = 'UNANIMOUS';
  } else {
    split = 'MINORITY';
    minoritySide = agreeIds.length < disagreeIds.length ? 'AGREE' : 'DISAGREE';
    defenderIds = minoritySide === 'AGREE' ? agreeIds : disagreeIds;
    judgeIds = minoritySide === 'AGREE' ? disagreeIds : agreeIds;
  }

  return {
    ...state,
    ballots,
    split,
    minoritySide,
    defenderIds,
    defenderIndex: 0,
    judgeIds,
    judgeIndex: 0,
    judgments: [],
    phase: 'SPLIT'
  };
}

function requirePhase(state: HotTakesGameState, phase: HotTakesGameState['phase']): void {
  if (state.phase !== phase) {
    throw new Error(`Cannot do that during ${state.phase}`);
  }
}

export function createGame(config: HotTakesConfig): HotTakesGameState {
  const valid = assertConfig(config);
  const seeded: HotTakesGameState = {
    players: valid.stored.players.map(createPlayer),
    currentRound: 1,
    totalRounds: valid.stored.totalRounds,
    phase: 'REVEAL',
    take: null,
    voterIndex: 0,
    ballots: [],
    split: null,
    minoritySide: null,
    defenderIds: [],
    defenderIndex: 0,
    judgeIds: [],
    judgeIndex: 0,
    judgments: [],
    defenseLanded: null,
    pointsAwarded: [],
    deck: [],
    usedTakeIds: [],
    recycledDeck: false,
    catalog: valid.catalog,
    config: valid.stored,
    rng: valid.rng
  };
  return drawTake({ ...seeded, deck: freshDeck(seeded) });
}

export function resetGame(state: HotTakesGameState): HotTakesGameState {
  return createGame({
    ...state.config,
    rng: state.rng,
    takes: state.catalog
  });
}

export function beginVoting(state: HotTakesGameState): HotTakesGameState {
  requirePhase(state, 'REVEAL');
  return {
    ...state,
    ...blankRound(),
    take: state.take,
    phase: 'VOTE_HANDOFF'
  };
}

export function confirmHandoff(state: HotTakesGameState): HotTakesGameState {
  if (state.phase === 'VOTE_HANDOFF') {
    return { ...state, phase: 'VOTE' };
  }
  if (state.phase === 'DEFEND_HANDOFF') {
    return { ...state, phase: 'DEFEND' };
  }
  if (state.phase === 'JUDGE_HANDOFF') {
    return { ...state, phase: 'JUDGE' };
  }
  throw new Error(`Cannot do that during ${state.phase}`);
}

export function castVote(state: HotTakesGameState, side: HotTakesSide): HotTakesGameState {
  requirePhase(state, 'VOTE');
  if (side !== 'AGREE' && side !== 'DISAGREE') {
    throw new Error('Pick agree or disagree');
  }
  const player = state.players[state.voterIndex];
  if (!player) {
    throw new Error('No voter is waiting');
  }
  const ballots = [...state.ballots, { playerId: player.id, side }];
  if (state.voterIndex + 1 < state.players.length) {
    return {
      ...state,
      ballots,
      voterIndex: state.voterIndex + 1,
      phase: 'VOTE_HANDOFF'
    };
  }
  return applyTally(state, ballots);
}

export function continueFromSplit(state: HotTakesGameState): HotTakesGameState {
  requirePhase(state, 'SPLIT');
  if (state.split === 'MINORITY' && state.defenderIds.length > 0) {
    return { ...state, defenderIndex: 0, phase: 'DEFEND_HANDOFF' };
  }
  return {
    ...state,
    defenseLanded: null,
    pointsAwarded: [],
    phase: 'ROUND_RESULT'
  };
}

export function finishDefense(state: HotTakesGameState): HotTakesGameState {
  requirePhase(state, 'DEFEND');
  if (state.defenderIndex + 1 < state.defenderIds.length) {
    return {
      ...state,
      defenderIndex: state.defenderIndex + 1,
      phase: 'DEFEND_HANDOFF'
    };
  }
  return {
    ...state,
    judgeIndex: 0,
    judgments: [],
    phase: 'JUDGE_HANDOFF'
  };
}

export function castJudgment(state: HotTakesGameState, convinced: boolean): HotTakesGameState {
  requirePhase(state, 'JUDGE');
  const judge = state.players.find(player => player.id === state.judgeIds[state.judgeIndex]);
  if (!judge) {
    throw new Error('No judge is waiting');
  }
  const judgments: HotTakesJudgment[] = [...state.judgments, { playerId: judge.id, convinced }];
  if (state.judgeIndex + 1 < state.judgeIds.length) {
    return {
      ...state,
      judgments,
      judgeIndex: state.judgeIndex + 1,
      phase: 'JUDGE_HANDOFF'
    };
  }

  const yesVotes = judgments.filter(judgment => judgment.convinced).length;
  const defenseLanded = yesVotes * 2 > judgments.length;
  const awarded = new Set(defenseLanded ? state.defenderIds : []);
  return {
    ...state,
    judgments,
    defenseLanded,
    pointsAwarded: defenseLanded ? [...state.defenderIds] : [],
    players: state.players.map(player => {
      if (!state.defenderIds.includes(player.id)) {
        return player;
      }
      return {
        ...player,
        defenses: player.defenses + 1,
        defensesWon: player.defensesWon + (awarded.has(player.id) ? 1 : 0),
        score: player.score + (awarded.has(player.id) ? 1 : 0)
      };
    }),
    phase: 'ROUND_RESULT'
  };
}

export function nextRound(state: HotTakesGameState): HotTakesGameState {
  requirePhase(state, 'ROUND_RESULT');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return drawTake({
    ...state,
    currentRound: state.currentRound + 1
  });
}

export function getLeaderboard(state: HotTakesGameState): HotTakesLeaderboardEntry[] {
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

export function getWinners(state: HotTakesGameState): HotTakesLeaderboardEntry[] {
  const board = getLeaderboard(state);
  const top = board[0]?.score ?? 0;
  return board.filter(entry => entry.score === top);
}

function activePlayer(state: HotTakesGameState): { id: string; name: string } | null {
  if (state.phase === 'VOTE_HANDOFF' || state.phase === 'VOTE') {
    const player = state.players[state.voterIndex];
    return player ? { id: player.id, name: player.name } : null;
  }
  if (state.phase === 'DEFEND_HANDOFF' || state.phase === 'DEFEND') {
    const id = state.defenderIds[state.defenderIndex];
    return id ? { id, name: nameOf(state, id) } : null;
  }
  if (state.phase === 'JUDGE_HANDOFF' || state.phase === 'JUDGE') {
    const id = state.judgeIds[state.judgeIndex];
    return id ? { id, name: nameOf(state, id) } : null;
  }
  return null;
}

export function publicView(state: HotTakesGameState): HotTakesPublicView {
  const revealed = REVEALED_PHASES.has(state.phase);
  const winners = getWinners(state);
  return {
    phase: state.phase,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    take: state.take,
    activePlayer: activePlayer(state),
    agreeNames: revealed ? idsOnSide(state.ballots, state.players, 'AGREE').map(id => nameOf(state, id)) : null,
    disagreeNames: revealed ? idsOnSide(state.ballots, state.players, 'DISAGREE').map(id => nameOf(state, id)) : null,
    split: revealed ? state.split : null,
    minoritySide: revealed ? state.minoritySide : null,
    defenderNames: revealed ? state.defenderIds.map(id => nameOf(state, id)) : [],
    defenseLanded: state.phase === 'ROUND_RESULT' || state.phase === 'GAME_OVER' ? state.defenseLanded : null,
    pointsAwarded: state.phase === 'ROUND_RESULT' || state.phase === 'GAME_OVER' ? state.pointsAwarded.map(id => nameOf(state, id)) : [],
    leaderboard: getLeaderboard(state),
    winners,
    anyoneScored: winners.some(winner => winner.score > 0)
  };
}

export function isKnownHeat(value: string): value is HotTakesHeat {
  return HEATS.includes(value as HotTakesHeat);
}
