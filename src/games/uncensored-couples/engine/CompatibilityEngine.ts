import { CompatibilityScore, MatchStatistics } from './CouplesMatchTypes';

export interface CompatibilityInput {
  skipped: boolean;
  isMatch: boolean;
}

export function calculateCompatibility(items: CompatibilityInput[]): MatchStatistics {
  let matches = 0;
  let mismatches = 0;
  let skipped = 0;

  items.forEach(item => {
    if (item.skipped) {
      skipped += 1;
      return;
    }
    if (item.isMatch) {
      matches += 1;
      return;
    }
    mismatches += 1;
  });

  const eligible = matches + mismatches;
  const percentage = eligible === 0 ? null : Math.round((matches / eligible) * 100);

  return {
    totalQuestions: items.length,
    matches,
    mismatches,
    skipped,
    eligible,
    percentage
  };
}

export function describeCompatibility(percentage: number | null): CompatibilityScore {
  if (percentage === null) {
    return {
      percentage: null,
      title: null,
      message: 'Not enough answers to calculate compatibility.'
    };
  }

  if (percentage >= 100) {
    return {
      percentage,
      title: 'PERFECTLY IN SYNC!',
      message: 'Either you are soulmates, or someone has been reading minds!'
    };
  }

  if (percentage >= 81) {
    return {
      percentage,
      title: 'ALMOST TELEPATHIC',
      message: 'You two are seriously in sync.'
    };
  }

  if (percentage >= 61) {
    return {
      percentage,
      title: 'PARTNER EXPERT',
      message: 'You understand each other pretty well!'
    };
  }

  if (percentage >= 41) {
    return {
      percentage,
      title: 'GETTING THERE',
      message: 'You know each other, but surprises are still waiting.'
    };
  }

  if (percentage >= 21) {
    return {
      percentage,
      title: 'WORK IN PROGRESS',
      message: 'There is plenty more to discover about each other.'
    };
  }

  return {
    percentage,
    title: 'STRANGERS IN LOVE',
    message: 'You might be sharing a relationship, but clearly there are still some mysteries!'
  };
}
