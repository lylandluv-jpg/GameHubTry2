import { SHOWDOWN_SCENARIOS } from './scenarios';
import {
  LoveLanguage,
  ShowdownConfig,
  ShowdownGameState,
  ShowdownPick,
  ShowdownPublicOption,
  ShowdownPublicView,
  ShowdownScenario,
  ShowdownStoredConfig,
  ShowdownSummary,
  LanguageTally
} from './ShowdownTypes';
import {
  defaultRng,
  LANGUAGE_LABEL,
  LOVE_LANGUAGES,
  MAX_ROUNDS,
  MIN_ROUNDS,
  scenariosFor,
  shuffle
} from './ShowdownUtils';

function assertConfig(config: ShowdownConfig): {
  stored: ShowdownStoredConfig;
  rng: () => number;
  catalog: ShowdownScenario[];
} {
  const partnerA = config.partnerA?.trim() ?? '';
  const partnerB = config.partnerB?.trim() ?? '';
  if (!partnerA || !partnerB) {
    throw new Error('Both partners need a name');
  }
  if (partnerA.toLowerCase() === partnerB.toLowerCase()) {
    throw new Error('Partner names must be different');
  }
  if (!Number.isInteger(config.totalRounds) || config.totalRounds < MIN_ROUNDS || config.totalRounds > MAX_ROUNDS) {
    throw new Error(`Rounds must be between ${MIN_ROUNDS} and ${MAX_ROUNDS}`);
  }
  const catalog = scenariosFor(config.scenarios ?? SHOWDOWN_SCENARIOS);
  if (catalog.length === 0) {
    throw new Error('The scenario deck is empty');
  }
  catalog.forEach(scenario => {
    if (scenario.options.length !== LOVE_LANGUAGES.length) {
      throw new Error('Every scenario needs one option per love language');
    }
  });
  return {
    stored: { partnerA, partnerB, totalRounds: config.totalRounds },
    rng: config.rng ?? defaultRng,
    catalog
  };
}

function requirePhase(state: ShowdownGameState, phase: ShowdownGameState['phase']): void {
  if (state.phase !== phase) {
    throw new Error(`Cannot do that during ${state.phase}`);
  }
}

function scenarioById(catalog: readonly ShowdownScenario[], id: string): ShowdownScenario {
  const scenario = catalog.find(item => item.id === id);
  if (!scenario) {
    throw new Error('Scenario is missing from the deck');
  }
  return scenario;
}

function deal(state: ShowdownGameState, round: number): ShowdownGameState {
  let deck = state.deck;
  if (deck.length === 0) {
    deck = shuffle(state.catalog.map(item => item.id), state.rng);
  }
  const [nextId, ...rest] = deck;
  return {
    ...state,
    currentRound: round,
    phase: 'PASS_A',
    scenario: scenarioById(state.catalog, nextId),
    partnerAOptionId: null,
    partnerBOptionId: null,
    deck: rest
  };
}

function optionById(scenario: ShowdownScenario, optionId: string): ShowdownScenario['options'][number] {
  const option = scenario.options.find(item => item.id === optionId);
  if (!option) {
    throw new Error('That choice is not in this scenario');
  }
  return option;
}

function toPublicOption(scenario: ShowdownScenario, optionId: string | null): ShowdownPublicOption | null {
  if (!optionId) {
    return null;
  }
  const option = optionById(scenario, optionId);
  return {
    id: option.id,
    language: option.language,
    label: LANGUAGE_LABEL[option.language],
    text: option.text
  };
}

function tally(history: ShowdownPick[], catalog: readonly ShowdownScenario[], side: 'a' | 'b'): LanguageTally[] {
  const counts = new Map<LoveLanguage, number>(LOVE_LANGUAGES.map(language => [language, 0]));
  history.forEach(pick => {
    const scenario = scenarioById(catalog, pick.scenarioId);
    const optionId = side === 'a' ? pick.partnerAOptionId : pick.partnerBOptionId;
    const language = optionById(scenario, optionId).language;
    counts.set(language, (counts.get(language) ?? 0) + 1);
  });
  return LOVE_LANGUAGES.map(language => ({ language, count: counts.get(language) ?? 0 }));
}

function topLanguages(rows: LanguageTally[]): LoveLanguage[] {
  const best = Math.max(...rows.map(row => row.count));
  return rows.filter(row => row.count === best && best > 0).map(row => row.language);
}

export function buildSummary(state: ShowdownGameState): ShowdownSummary {
  const partnerA = tally(state.history, state.catalog, 'a');
  const partnerB = tally(state.history, state.catalog, 'b');
  return {
    matches: state.history.filter(pick => pick.matched).length,
    rounds: state.history.length,
    partnerA,
    partnerB,
    topA: topLanguages(partnerA),
    topB: topLanguages(partnerB)
  };
}

export function createGame(config: ShowdownConfig): ShowdownGameState {
  const valid = assertConfig(config);
  const seeded: ShowdownGameState = {
    partnerA: valid.stored.partnerA,
    partnerB: valid.stored.partnerB,
    currentRound: 1,
    totalRounds: valid.stored.totalRounds,
    phase: 'PASS_A',
    scenario: null,
    partnerAOptionId: null,
    partnerBOptionId: null,
    history: [],
    deck: shuffle(valid.catalog.map(item => item.id), valid.rng),
    catalog: valid.catalog,
    config: valid.stored,
    rng: valid.rng
  };
  return deal(seeded, 1);
}

export function resetGame(state: ShowdownGameState): ShowdownGameState {
  return createGame({
    ...state.config,
    rng: state.rng,
    scenarios: state.catalog
  });
}

export function confirmPass(state: ShowdownGameState): ShowdownGameState {
  if (state.phase === 'PASS_A') {
    return { ...state, phase: 'PICK_A' };
  }
  if (state.phase === 'PASS_B') {
    return { ...state, phase: 'PICK_B' };
  }
  throw new Error(`Cannot do that during ${state.phase}`);
}

export function choose(state: ShowdownGameState, optionId: string): ShowdownGameState {
  if (!state.scenario) {
    throw new Error('No scenario is on screen');
  }
  optionById(state.scenario, optionId);
  if (state.phase === 'PICK_A') {
    return { ...state, partnerAOptionId: optionId, phase: 'PASS_B' };
  }
  if (state.phase === 'PICK_B') {
    if (!state.partnerAOptionId) {
      throw new Error('The first partner has not chosen yet');
    }
    const matched = state.partnerAOptionId === optionId;
    const pick: ShowdownPick = {
      scenarioId: state.scenario.id,
      partnerAOptionId: state.partnerAOptionId,
      partnerBOptionId: optionId,
      matched
    };
    return {
      ...state,
      partnerBOptionId: optionId,
      history: [...state.history, pick],
      phase: 'COMPARE'
    };
  }
  throw new Error(`Cannot do that during ${state.phase}`);
}

export function nextRound(state: ShowdownGameState): ShowdownGameState {
  requirePhase(state, 'COMPARE');
  if (state.currentRound >= state.totalRounds) {
    return { ...state, phase: 'SUMMARY' };
  }
  return deal(state, state.currentRound + 1);
}

export function publicView(state: ShowdownGameState): ShowdownPublicView {
  const scenario = state.scenario;
  const reveal = state.phase === 'COMPARE' || state.phase === 'SUMMARY';
  const options = scenario
    ? scenario.options.map(option => ({
      id: option.id,
      language: option.language,
      label: LANGUAGE_LABEL[option.language],
      text: option.text
    }))
    : [];
  const activePartner = state.phase === 'PASS_A' || state.phase === 'PICK_A'
    ? state.partnerA
    : state.phase === 'PASS_B' || state.phase === 'PICK_B'
      ? state.partnerB
      : null;
  return {
    phase: state.phase,
    partnerA: state.partnerA,
    partnerB: state.partnerB,
    currentRound: state.currentRound,
    totalRounds: state.totalRounds,
    prompt: scenario?.prompt ?? null,
    options: state.phase === 'PICK_A' || state.phase === 'PICK_B' || reveal ? options : [],
    activePartner,
    partnerAChoice: reveal && scenario ? toPublicOption(scenario, state.partnerAOptionId) : null,
    partnerBChoice: reveal && scenario ? toPublicOption(scenario, state.partnerBOptionId) : null,
    matched: reveal ? state.partnerAOptionId !== null && state.partnerAOptionId === state.partnerBOptionId : null,
    summary: state.phase === 'SUMMARY' ? buildSummary(state) : null
  };
}
