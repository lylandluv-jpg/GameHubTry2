import { standardDeck } from './deck';
import {
  PlayingCard,
  RideConfig,
  RideGameState,
  RideLogEntry,
  RidePhase,
  RidePlayer,
  RidePublicView,
  RideStage,
  RideStanding,
  RideStoredConfig
} from './RideTypes';
import {
  cardsFor,
  choicesFor,
  defaultRng,
  MAX_PLAYERS,
  MAX_RIDES,
  MIN_PLAYERS,
  MIN_RIDES,
  nextStage,
  shuffle,
  STAGE_LABELS,
  STAGE_ORDER
} from './RideUtils';

type CallResult = boolean | 'push';

function assertConfig(config: RideConfig): {
  stored: RideStoredConfig;
  rng: () => number;
  catalog: PlayingCard[];
} {
  if (!config.players || config.players.length < MIN_PLAYERS) {
    throw new Error(`At least ${MIN_PLAYERS} player is required`);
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
  if (!Number.isInteger(config.totalRides) || config.totalRides < MIN_RIDES || config.totalRides > MAX_RIDES) {
    throw new Error(`Rides must be between ${MIN_RIDES} and ${MAX_RIDES}`);
  }
  return {
    stored: { players, totalRides: config.totalRides },
    rng: config.rng ?? defaultRng,
    catalog: cardsFor(config.deck)
  };
}

function assertPhase(state: RideGameState, phase: RidePhase): void {
  if (state.phase !== phase) {
    throw new Error('That action is out of turn');
  }
}

function playerById(state: RideGameState, playerId: string): RidePlayer {
  const player = state.players.find(item => item.id === playerId);
  if (!player) {
    throw new Error('That player is not in this game');
  }
  return player;
}

function drawCard(state: RideGameState): { card: PlayingCard; deck: PlayingCard[] } {
  let deck = state.deck;
  if (deck.length === 0) {
    const gone = new Set([...state.shown.map(card => card.id), ...state.buried]);
    const fresh = standardDeck().filter(card => !gone.has(card.id));
    if (fresh.length === 0) {
      throw new Error('The deck is empty');
    }
    deck = shuffle(fresh, state.rng);
  }
  const [card, ...rest] = deck;
  return { card, deck: rest };
}

function beginRide(state: RideGameState): RideGameState {
  const rider = state.players[(state.rideNumber - 1) % state.players.length];
  const deck = state.preserveOrder ? [...state.catalog] : shuffle(state.catalog, state.rng);
  return {
    ...state,
    phase: state.players.length === 1 ? 'GUESS' : 'HANDOFF',
    riderId: rider.id,
    stage: 'COLOR',
    choice: null,
    shown: [],
    lastCard: null,
    correct: null,
    deck,
    buried: []
  };
}

function standings(players: readonly RidePlayer[]): RideStanding[] {
  return [...players]
    .sort((left, right) => right.rides - left.rides || left.name.localeCompare(right.name))
    .map(player => ({ name: player.name, rides: player.rides }));
}

function judge(stage: RideStage, choice: string, card: PlayingCard, shown: readonly PlayingCard[]): CallResult {
  if (stage === 'COLOR') {
    return card.color === choice;
  }
  if (stage === 'RANK') {
    const previous = shown[0].rank;
    if (card.rank === previous) {
      return 'push';
    }
    return choice === 'higher' ? card.rank > previous : card.rank < previous;
  }
  if (stage === 'WINDOW') {
    const low = Math.min(shown[0].rank, shown[1].rank);
    const high = Math.max(shown[0].rank, shown[1].rank);
    if (card.rank === low || card.rank === high) {
      return 'push';
    }
    const inside = card.rank > low && card.rank < high;
    return choice === 'inside' ? inside : !inside;
  }
  return card.suit === choice;
}

function finishRide(state: RideGameState, shown: PlayingCard[], completed: boolean): RideGameState {
  const rider = playerById(state, state.riderId);
  const entry: RideLogEntry = {
    ride: state.rideNumber,
    riderName: rider.name,
    completed,
    fellAt: completed ? null : state.stage,
    cards: shown.map(card => card.label)
  };
  return {
    ...state,
    shown,
    lastCard: shown[shown.length - 1] ?? null,
    correct: completed,
    phase: 'RIDE_RESULT',
    players: state.players.map(player => (
      completed && player.id === rider.id ? { ...player, rides: player.rides + 1 } : player
    )),
    log: [...state.log, entry]
  };
}

function resolve(state: RideGameState, choice: string): RideGameState {
  const allowed = new Set(choicesFor(state.stage).map(item => item.id));
  if (!allowed.has(choice)) {
    throw new Error('That call is not on this card');
  }
  const drawn = drawCard(state);
  const outcome = judge(state.stage, choice, drawn.card, state.shown);
  const base = { ...state, deck: drawn.deck, choice, lastCard: drawn.card };
  if (outcome === 'push') {
    return {
      ...base,
      phase: 'PUSH',
      correct: null,
      buried: [...state.buried, drawn.card.id]
    };
  }
  if (!outcome) {
    return finishRide(base, [...state.shown, drawn.card], false);
  }
  const shown = [...state.shown, drawn.card];
  if (state.stage === 'SUIT') {
    return finishRide({ ...base, shown }, shown, true);
  }
  return {
    ...base,
    shown,
    stage: nextStage(state.stage),
    choice: null,
    correct: true,
    phase: 'GUESS'
  };
}

function promptFor(state: RideGameState): string | null {
  if (state.phase !== 'GUESS') {
    return null;
  }
  if (state.stage === 'COLOR') {
    return 'What color is the first card?';
  }
  if (state.stage === 'RANK') {
    return `Higher or lower than ${state.shown[0].label}?`;
  }
  if (state.stage === 'WINDOW') {
    const low = state.shown[0].rank <= state.shown[1].rank ? state.shown[0] : state.shown[1];
    const high = low === state.shown[0] ? state.shown[1] : state.shown[0];
    return `Inside or outside ${low.label} and ${high.label}?`;
  }
  return 'Name the suit.';
}

export function createGame(config: RideConfig): RideGameState {
  const checked = assertConfig(config);
  const shell: RideGameState = {
    players: checked.stored.players.map(player => ({ ...player, rides: 0 })),
    rideNumber: 1,
    totalRides: checked.stored.totalRides,
    phase: 'GUESS',
    riderId: '',
    stage: 'COLOR',
    choice: null,
    shown: [],
    lastCard: null,
    correct: null,
    deck: [],
    buried: [],
    log: [],
    catalog: checked.catalog,
    preserveOrder: Boolean(config.deck),
    config: checked.stored,
    rng: checked.rng
  };
  return beginRide(shell);
}

export function confirmHandoff(state: RideGameState): RideGameState {
  assertPhase(state, 'HANDOFF');
  return { ...state, phase: 'GUESS' };
}

export function guess(state: RideGameState, choice: string): RideGameState {
  assertPhase(state, 'GUESS');
  return resolve(state, choice.trim());
}

export function drawAgain(state: RideGameState): RideGameState {
  assertPhase(state, 'PUSH');
  if (!state.choice) {
    throw new Error('There is no call to keep');
  }
  return resolve({ ...state, phase: 'GUESS' }, state.choice);
}

export function nextRide(state: RideGameState): RideGameState {
  assertPhase(state, 'RIDE_RESULT');
  if (state.rideNumber >= state.totalRides) {
    return { ...state, phase: 'GAME_OVER' };
  }
  return beginRide({ ...state, rideNumber: state.rideNumber + 1 });
}

export function resetGame(state: RideGameState): RideGameState {
  return createGame({
    players: state.config.players,
    totalRides: state.config.totalRides,
    rng: state.rng,
    deck: state.preserveOrder ? state.catalog : undefined
  });
}

export function publicView(state: RideGameState): RidePublicView {
  const riderName = state.riderId ? playerById(state, state.riderId).name : '';
  const guessing = state.phase === 'GUESS';
  const latest = state.log[state.log.length - 1];
  const showLast = state.phase === 'PUSH' || state.phase === 'RIDE_RESULT';
  return {
    phase: state.phase,
    rideNumber: state.rideNumber,
    totalRides: state.totalRides,
    riderName,
    cardNumber: Math.min(STAGE_ORDER.indexOf(state.stage) + 1, 4),
    stage: guessing || state.phase === 'PUSH' ? state.stage : null,
    stageLabel: guessing || state.phase === 'PUSH' ? STAGE_LABELS[state.stage] : null,
    prompt: promptFor(state),
    cards: state.shown.map(card => ({ label: card.label, color: card.color })),
    lastCard: showLast && state.lastCard ? { label: state.lastCard.label, color: state.lastCard.color } : null,
    choices: guessing ? choicesFor(state.stage) : null,
    correct: state.phase === 'RIDE_RESULT' ? state.correct : null,
    completed: state.phase === 'RIDE_RESULT' ? latest?.completed ?? null : null,
    fellAt: state.phase === 'RIDE_RESULT' && latest?.fellAt ? STAGE_LABELS[latest.fellAt] : null,
    standings: standings(state.players),
    log: state.phase === 'GAME_OVER' ? state.log : null
  };
}
