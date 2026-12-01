import { SHOWDOWN_SCENARIOS } from './scenarios';
import { LoveLanguage, ShowdownScenario } from './ShowdownTypes';

export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 8;
export const DEFAULT_ROUNDS = 6;

export const LANGUAGE_LABEL: Record<LoveLanguage, string> = {
  words: 'Words of Affirmation',
  time: 'Quality Time',
  gifts: 'Receiving Gifts',
  service: 'Acts of Service',
  touch: 'Physical Touch'
};

export const LOVE_LANGUAGES: LoveLanguage[] = ['words', 'time', 'gifts', 'service', 'touch'];

export const SHOWDOWN_RULES = [
  'A short scenario appears. There are five ways to answer, one for each love language.',
  'Pass the phone. Each partner privately picks what they would want.',
  'Choices stay hidden until both of you have locked one in.',
  'The phone shows both wants side by side, then you talk about the difference or the match.',
  'At the end you see how often you matched and which language each of you reached for most.'
];

export function defaultRng(): number {
  return Math.random();
}

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swapIndex];
    copy[swapIndex] = current;
  }
  return copy;
}

export function scenariosFor(catalog: readonly ShowdownScenario[] = SHOWDOWN_SCENARIOS): ShowdownScenario[] {
  return catalog.map(scenario => ({
    ...scenario,
    options: scenario.options.map(option => ({ ...option }))
  }));
}
