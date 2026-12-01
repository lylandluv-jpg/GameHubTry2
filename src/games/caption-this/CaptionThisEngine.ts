import { CAPTION_SCENES } from './scenes';
import {
  CaptionBallot,
  CaptionEntry,
  CaptionLeaderboardEntry,
  CaptionPublicEntry,
  CaptionScene,
  CaptionThisConfig,
  CaptionThisGameState,
  CaptionThisPublicView,
  CaptionThisStoredConfig
} from './CaptionThisTypes';
import {
  blankPhoto,
  CHARACTER_LIMIT,
  cleanCaption,
  defaultRng,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  PHOTO_NOTE_LIMIT,
  scenesFor,
  shuffle
} from './CaptionThisUtils';

function assertConfig(config: CaptionThisConfig): {
  stored: CaptionThisStoredConfig;
  rng: () => number;
  catalog: CaptionScene[];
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
  if (config.source !== 'emoji' && config.source !== 'photo') {
    throw new Error('Choose emoji scenes or a real photo');
  }
  const catalog = scenesFor(config.scenes ?? CAPTION_SCENES);
  if (config.source === 'emoji' && catalog.length === 0) {
    throw new Error('The scene deck is empty');
  }
  return {
    stored: { players, totalRounds: config.totalRounds, source: config.source },
    rng: config.rng ?? defaultRng,
    catalog
  };
}

function requirePhase(state: CaptionThisGameState, phase: CaptionThisGameState['phase']): void {
  if (state.phase !== phase) {
    throw new Error(`Cannot do that during ${state.phase}`);
  }
}

function sceneById(catalog: readonly CaptionScene[], id: string): CaptionScene {
  const scene = catalog.find(item => item.id === id);
  if (!scene) {
    throw new Error('Scene is missing from the deck');
  }
  return scene;
}

function nameOf(state: CaptionThisGameState, playerId: string): string {
  return state.players.find(player => player.id === playerId)?.name ?? 'Player';
}

function openRound(state: CaptionThisGameState, round: number): CaptionThisGameState {
  const cleared: CaptionThisGameState = {
    ...state,
    currentRound: round,
    writerIndex: 0,
    voterIndex: 0,
    entries: [],
    ballots: [],
    phase: 'SCENE'
  };
  if (state.source === 'photo') {
    return { ...cleared, scene: blankPhoto(round) };
  }
  return drawScene(cleared);
}

function drawScene(state: CaptionThisGameState): CaptionThisGameState {
  let deck = state.deck;
  let usedSceneIds = state.usedSceneIds;
  if (deck.length === 0) {
    deck = shuffle(state.catalog.map(item => item.id), state.rng);
    usedSceneIds = [];
  }
  const [nextId, ...rest] = deck;
  return {
    ...state,
    scene: sceneById(state.catalog, nextId),
    deck: rest,
    usedSceneIds: [...usedSceneIds, nextId],
    phase: 'SCENE'
  };
}

function votesFor(state: CaptionThisGameState, captionId: string): number {
  return state.ballots.filter(ballot => ballot.captionId === captionId).length;
}

export function createGame(config: CaptionThisConfig): CaptionThisGameState {
  const valid = assertConfig(config);
  const seeded: CaptionThisGameState = {
    players: valid.stored.players.map(player => ({ ...player, score: 0 })),
    currentRound: 1,
    totalRounds: valid.stored.totalRounds,
    source: valid.stored.source,
    phase: 'SCENE',
    scene: blankPhoto(1),
    writerIndex: 0,
    voterIndex: 0,
    entries: [],
    ballots: [],
    deck: [],
    usedSceneIds: [],
    catalog: valid.catalog,
    config: valid.stored,
    rng: valid.rng
  };
  if (valid.stored.source === 'photo') {
    return seeded;
  }
  return drawScene({
    ...seeded,
    deck: shuffle(seeded.catalog.map(item => item.id), seeded.rng)
  });
}

export function resetGame(state: CaptionThisGameState): CaptionThisGameState {
  return createGame({
    ...state.config,
    rng: state.rng,
    scenes: state.catalog
  });
}

export function lockPhoto(state: CaptionThisGameState, rawNote: string): CaptionThisGameState {
  requirePhase(state, 'SCENE');
  if (state.source !== 'photo') {
    throw new Error('This round is already an emoji scene');
  }
  const note = cleanCaption(rawNote);
  if (note.length > PHOTO_NOTE_LIMIT) {
    throw new Error(`Keep the photo note under ${PHOTO_NOTE_LIMIT} characters`);
  }
  return beginWriting({
    ...state,
    scene: {
      ...state.scene,
      emojis: '📷',
      setting: note || 'The photo on the table',
      source: 'photo'
    }
  });
}

export function beginWriting(state: CaptionThisGameState): CaptionThisGameState {
  requirePhase(state, 'SCENE');
  if (state.source === 'photo' && state.scene.setting.length === 0) {
    throw new Error('Show the photo first');
  }
  return { ...state, writerIndex: 0, entries: [], phase: 'WRITE_HANDOFF' };
}

export function confirmHandoff(state: CaptionThisGameState): CaptionThisGameState {
  if (state.phase === 'WRITE_HANDOFF') {
    return { ...state, phase: 'WRITE' };
  }
  if (state.phase === 'VOTE_HANDOFF') {
    return { ...state, phase: 'VOTE' };
  }
  throw new Error(`Cannot do that during ${state.phase}`);
}

export function submitCaption(state: CaptionThisGameState, raw: string): CaptionThisGameState {
  requirePhase(state, 'WRITE');
  const text = cleanCaption(raw);
  if (!text) {
    throw new Error('Write a caption first');
  }
  if (text.length > CHARACTER_LIMIT) {
    throw new Error(`Keep it under ${CHARACTER_LIMIT} characters`);
  }
  const player = state.players[state.writerIndex];
  if (!player) {
    throw new Error('No writer is waiting');
  }
  const entries: CaptionEntry[] = [...state.entries, { id: `cap-${player.id}`, playerId: player.id, text }];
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

export function startVoting(state: CaptionThisGameState): CaptionThisGameState {
  requirePhase(state, 'READ');
  return { ...state, voterIndex: 0, ballots: [], phase: 'VOTE_HANDOFF' };
}

export function castVote(state: CaptionThisGameState, captionId: string): CaptionThisGameState {
  requirePhase(state, 'VOTE');
  const voter = state.players[state.voterIndex];
  if (!voter) {
    throw new Error('No voter is waiting');
  }
  const caption = state.entries.find(entry => entry.id === captionId);
  if (!caption) {
    throw new Error('That caption is not on the card');
  }
  if (caption.playerId === voter.id) {
    throw new Error('You cannot vote for your own caption');
  }
  const ballots: CaptionBallot[] = [...state.ballots, { voterId: voter.id, captionId }];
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
      const gained = entry ? ballots.filter(ballot => ballot.captionId === entry.id).length : 0;
      return { ...player, score: player.score + gained };
    }),
    phase: 'RESULT'
  };
}

export function nextRound(state: CaptionThisGameState): CaptionThisGameState {
  requirePhase(state, 'RESULT');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return openRound(state, state.currentRound + 1);
}

export function getLeaderboard(state: CaptionThisGameState): CaptionLeaderboardEntry[] {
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

export function getWinners(state: CaptionThisGameState): CaptionLeaderboardEntry[] {
  const board = getLeaderboard(state);
  const top = board[0]?.score ?? 0;
  return board.filter(entry => entry.score === top);
}

function activePlayer(state: CaptionThisGameState): { id: string; name: string } | null {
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

function visibleCaptions(state: CaptionThisGameState): CaptionPublicEntry[] {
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

export function publicView(state: CaptionThisGameState): CaptionThisPublicView {
  const winners = getWinners(state);
  return {
    phase: state.phase,
    source: state.source,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    scene: state.scene,
    activePlayer: activePlayer(state),
    captions: visibleCaptions(state),
    characterLimit: CHARACTER_LIMIT,
    leaderboard: getLeaderboard(state),
    winners,
    anyoneScored: winners.some(winner => winner.score > 0)
  };
}
