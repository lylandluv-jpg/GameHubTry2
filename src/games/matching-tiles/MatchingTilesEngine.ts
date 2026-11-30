import {
  ChallengeDifficulty,
  GameProgress,
  LeaderboardEntry,
  MatchingPlayer,
  MatchingTilesConfig,
  MatchingTilesState,
  Tile
} from './MatchingTilesTypes';
import {
  createTiles,
  defaultRng,
  DIFFICULTIES,
  MAX_PAIR_COUNT,
  MIN_PAIR_COUNT,
  pickChallenge
} from './MatchingTilesUtils';

const CHALLENGE_PHASES = new Set<MatchingTilesState['phase']>([
  'CHALLENGE_SELECTION',
  'CHALLENGE_ASSIGNED',
  'CHALLENGE_ACTIVE'
]);

function assertConfig(config: MatchingTilesConfig): {
  players: { id: string; name: string }[];
  pairCount: number;
  difficulties: ChallengeDifficulty[];
  rng: () => number;
} {
  if (!config.players || config.players.length < 2) {
    throw new Error('At least two players are required');
  }

  const players = config.players.map(player => ({
    id: player.id.trim(),
    name: player.name.trim()
  }));

  if (players.some(player => player.id.length === 0 || player.name.length === 0)) {
    throw new Error('Every player needs an id and a name');
  }

  const ids = new Set(players.map(player => player.id));
  if (ids.size !== players.length) {
    throw new Error('Player ids must be unique');
  }

  const names = new Set(players.map(player => player.name.toLowerCase()));
  if (names.size !== players.length) {
    throw new Error('Player names must be unique');
  }

  if (!Number.isInteger(config.pairCount) || config.pairCount < MIN_PAIR_COUNT || config.pairCount > MAX_PAIR_COUNT) {
    throw new Error(`Tile pairs must be between ${MIN_PAIR_COUNT} and ${MAX_PAIR_COUNT}`);
  }

  if (!config.difficulties || config.difficulties.length === 0) {
    throw new Error('Select at least one difficulty');
  }

  const difficulties = [...new Set(config.difficulties)];
  if (difficulties.some(difficulty => !DIFFICULTIES.includes(difficulty))) {
    throw new Error('Unknown difficulty');
  }

  return {
    players,
    pairCount: config.pairCount,
    difficulties,
    rng: config.rng ?? defaultRng
  };
}

function storedConfig(config: ReturnType<typeof assertConfig>): MatchingTilesState['config'] {
  return {
    players: config.players.map(player => ({ ...player })),
    pairCount: config.pairCount,
    difficulties: [...config.difficulties]
  };
}

export function createGame(config: MatchingTilesConfig): MatchingTilesState {
  const valid = assertConfig(config);
  return {
    phase: 'PLAYING',
    tiles: createTiles(valid.pairCount, valid.rng),
    players: valid.players.map(player => ({
      id: player.id,
      name: player.name,
      matches: 0
    })),
    currentPlayerIndex: 0,
    firstTileId: null,
    secondTileId: null,
    currentChallenge: null,
    assigneeId: null,
    usedChallengeIds: [],
    config: storedConfig(valid)
  };
}

export function getCurrentPlayer(state: MatchingTilesState): MatchingPlayer {
  return state.players[state.currentPlayerIndex];
}

export function getGameProgress(state: MatchingTilesState): GameProgress {
  const totalPairs = state.config.pairCount;
  const matchesFound = state.tiles.filter(tile => tile.matched).length / 2;
  const pairsRemaining = totalPairs - matchesFound;
  return {
    matchesFound,
    totalPairs,
    pairsRemaining,
    percent: totalPairs === 0 ? 0 : matchesFound / totalPairs
  };
}

export function getLeaderboard(state: MatchingTilesState): LeaderboardEntry[] {
  const sorted = [...state.players].sort((a, b) => {
    if (b.matches !== a.matches) {
      return b.matches - a.matches;
    }
    return a.name.localeCompare(b.name);
  });

  let previousMatches: number | null = null;
  let rank = 0;
  return sorted.map((player, index) => {
    if (previousMatches !== player.matches) {
      rank = index + 1;
      previousMatches = player.matches;
    }
    return {
      id: player.id,
      name: player.name,
      matches: player.matches,
      rank
    };
  });
}

export function getWinners(state: MatchingTilesState): LeaderboardEntry[] {
  const board = getLeaderboard(state);
  const top = board[0]?.matches ?? 0;
  return board.filter(entry => entry.matches === top);
}

export function isGameComplete(state: MatchingTilesState): boolean {
  return state.phase === 'GAME_OVER' && state.tiles.every(tile => tile.matched);
}

function findTile(tiles: readonly Tile[], tileId: string): Tile | undefined {
  return tiles.find(tile => tile.id === tileId);
}

export function revealTile(state: MatchingTilesState, tileId: string): MatchingTilesState {
  if (state.phase !== 'PLAYING') {
    return state;
  }

  const tile = findTile(state.tiles, tileId);
  if (!tile || tile.matched || tile.id === state.firstTileId) {
    return state;
  }

  if (state.firstTileId === null) {
    return {
      ...state,
      firstTileId: tile.id
    };
  }

  if (state.secondTileId !== null) {
    return state;
  }

  const first = findTile(state.tiles, state.firstTileId);
  if (!first) {
    return state;
  }

  if (first.pairId === tile.pairId) {
    const tiles = state.tiles.map(item => (
      item.id === first.id || item.id === tile.id
        ? { ...item, matched: true }
        : item
    ));
    const players = state.players.map((player, index) => (
      index === state.currentPlayerIndex
        ? { ...player, matches: player.matches + 1 }
        : player
    ));
    const currentChallenge = pickChallenge(
      state.config.difficulties,
      state.usedChallengeIds,
      defaultRng
    );
    const usedChallengeIds = state.usedChallengeIds.includes(currentChallenge.id)
      ? state.usedChallengeIds
      : [...state.usedChallengeIds, currentChallenge.id];

    return {
      ...state,
      tiles,
      players,
      secondTileId: tile.id,
      phase: 'CHALLENGE_SELECTION',
      currentChallenge,
      assigneeId: null,
      usedChallengeIds
    };
  }

  return {
    ...state,
    secondTileId: tile.id,
    phase: 'CHECKING_MATCH'
  };
}

export function resolveMismatch(state: MatchingTilesState): MatchingTilesState {
  if (state.phase !== 'CHECKING_MATCH') {
    return state;
  }

  return {
    ...state,
    phase: 'PLAYING',
    firstTileId: null,
    secondTileId: null,
    currentPlayerIndex: (state.currentPlayerIndex + 1) % state.players.length
  };
}

export function acceptChallenge(state: MatchingTilesState): MatchingTilesState {
  if (state.phase !== 'CHALLENGE_SELECTION' && state.phase !== 'CHALLENGE_ASSIGNED') {
    return state;
  }

  const assigneeId = state.phase === 'CHALLENGE_ASSIGNED'
    ? state.assigneeId
    : getCurrentPlayer(state).id;

  if (!assigneeId || !state.players.some(player => player.id === assigneeId)) {
    return state;
  }

  return {
    ...state,
    phase: 'CHALLENGE_ACTIVE',
    assigneeId
  };
}

export function assignChallenge(state: MatchingTilesState, playerId: string): MatchingTilesState {
  if (state.phase !== 'CHALLENGE_SELECTION') {
    return state;
  }

  const current = getCurrentPlayer(state);
  if (playerId === current.id) {
    return state;
  }

  const target = state.players.find(player => player.id === playerId);
  if (!target) {
    return state;
  }

  return {
    ...state,
    phase: 'CHALLENGE_ASSIGNED',
    assigneeId: target.id
  };
}

export function advanceRound(state: MatchingTilesState): MatchingTilesState {
  if (state.phase !== 'ROUND_COMPLETE') {
    return state;
  }

  if (state.tiles.every(tile => tile.matched)) {
    return {
      ...state,
      phase: 'GAME_OVER'
    };
  }

  return {
    ...state,
    phase: 'PLAYING'
  };
}

export function finishChallenge(state: MatchingTilesState): MatchingTilesState {
  if (!CHALLENGE_PHASES.has(state.phase)) {
    return state;
  }

  return advanceRound({
    ...state,
    phase: 'ROUND_COMPLETE',
    firstTileId: null,
    secondTileId: null,
    currentChallenge: null,
    assigneeId: null
  });
}

export function resetGame(state: MatchingTilesState, rng?: () => number): MatchingTilesState {
  return createGame({
    players: state.config.players,
    pairCount: state.config.pairCount,
    difficulties: state.config.difficulties,
    rng
  });
}
