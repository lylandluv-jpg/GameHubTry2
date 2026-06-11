// Content provider for True False Trivia
// Categories and statements for the trivia game

import { TrueFalseTriviaContent } from '../../types';
const triviaData = require('../../data/TruthFalseTrivia.json');

type TriviaDataItem = {
  statement: string;
  truth_value: boolean;
  explanation: string;
};

type TriviaCategory = {
  category: string;
  data: TriviaDataItem[];
};

const triviaJSON = triviaData as TriviaCategory[];

export const categories = triviaJSON.map((cat, index) => ({
  id: cat.category.toLowerCase().replace(/[^a-z0-9]/g, '_'),
  name: cat.category
}));

const getShuffledQuestions = (questions: TrueFalseTriviaContent[], count: number): TrueFalseTriviaContent[] => {
  const shuffled = [...questions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
};

export const getTriviaByCategories = (categoryIds: string[]): TrueFalseTriviaContent[] => {
  const allTrivia: TrueFalseTriviaContent[] = [];
  let counter = 1;

  categoryIds.forEach(categoryId => {
    const categoryData = triviaJSON.find(cat => {
      const id = cat.category.toLowerCase().replace(/[^a-z0-9]/g, '_');
      return id === categoryId;
    });

    if (categoryData) {
      const questions: TrueFalseTriviaContent[] = categoryData.data
        .filter(item => item.statement !== 'nan')
        .map((item, index) => ({
          id: `${categoryId}_${index + 1}`,
          statement: item.statement,
          isTrue: item.truth_value,
          explanation: item.explanation,
          category: categoryId
        }));

      const selectedQuestions = getShuffledQuestions(questions, 10);
      allTrivia.push(...selectedQuestions);
    }
  });

  return allTrivia.sort(() => Math.random() - 0.5);
};
