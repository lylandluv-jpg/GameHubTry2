import { KNOW_ME_QUESTIONS } from './questions';
import { KnowMeQuestion } from './KnowMeTypes';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 12;
export const DEFAULT_ROUNDS = 5;

export const KNOW_ME_RULES = [
  'One player is the subject. Friends, a partner, or the whole group predict how they would answer.',
  'Pass the phone. Each predictor locks a choice. Other guesses stay hidden.',
  'Then the subject locks the real answer while everyone else looks away.',
  'A matching guess scores one point for that predictor.',
  'The subject rotates each round. The highest score knows the room best.'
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

export function fillPrompt(prompt: string, name: string): string {
  return prompt.split('{name}').join(name);
}

export function questionsFor(questions: readonly KnowMeQuestion[] = KNOW_ME_QUESTIONS): KnowMeQuestion[] {
  if (questions.length === 0) {
    throw new Error('No questions are available');
  }
  const ids = new Set<string>();
  return questions.map(question => {
    const id = question.id.trim();
    const prompt = question.prompt.trim();
    if (!id || ids.has(id)) {
      throw new Error('Question ids must be unique');
    }
    if (!prompt.includes('{name}')) {
      throw new Error('Every question must name the subject');
    }
    if (!question.options || question.options.length < 2) {
      throw new Error('Every question needs at least two choices');
    }
    const optionIds = new Set<string>();
    const options = question.options.map(option => {
      const optionId = option.id.trim();
      const label = option.label.trim();
      if (!optionId || !label || optionIds.has(optionId)) {
        throw new Error('Each choice needs a unique id and a label');
      }
      optionIds.add(optionId);
      return { id: optionId, label };
    });
    ids.add(id);
    return { id, prompt, options };
  });
}
