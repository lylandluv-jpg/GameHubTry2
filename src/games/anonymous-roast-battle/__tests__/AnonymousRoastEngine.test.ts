import { ROAST_PROMPTS } from '../data/roastPrompts';
import { assertUniqueAuthor, createSubmission } from '../engine/AnonymousSubmissionEngine';
import { AnonymousRoastSession, createGame } from '../engine/AnonymousRoastEngine';
import { fisherYatesShuffle } from '../engine/FisherYates';
import { scoreRound } from '../engine/RoastScoringEngine';
import { AnonymousRevealEntry, RoastGameConfig } from '../engine/RoastTypes';

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
interface JestMatchers {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toThrow(expected?: unknown): void;
  toBeGreaterThan(expected: number): void;
}
declare function expect(value: unknown): JestMatchers;

const players = [
  { id: 'p1', name: 'Ava' },
  { id: 'p2', name: 'Leo' },
  { id: 'p3', name: 'Mia' }
];

function baseConfig(overrides: Partial<RoastGameConfig> = {}): RoastGameConfig {
  return {
    players,
    totalRounds: 2,
    difficulties: ['FRIENDLY'],
    characterLimit: 200,
    allowSkip: true,
    guestCanVote: true,
    guestCanSubmit: true,
    revealIdentities: true,
    scoring: { winnerPoints: 3, secondPoints: 2, participationPoints: 1 },
    rng: () => 0,
    now: () => 1000,
    ...overrides
  };
}

function messageOf(action: () => void): string {
  try {
    action();
  } catch (error) {
    return error instanceof Error ? error.message : '';
  }
  return '';
}

function writeRound(session: AnonymousRoastSession, lines: string[]): Map<string, string> {
  const byAuthor = new Map<string, string>();
  session.beginRoasting();
  let index = 0;
  while (session.getPhase() === 'SUBMISSION_HANDOFF') {
    session.readyForSubmission();
    const view = session.snapshot();
    const player = session.getCurrentPlayer();
    if (!player || view.phase !== 'SUBMISSION') {
      throw new Error('submission screen missing');
    }
    const previous = [...byAuthor.values()];
    const serialized = JSON.stringify(view);
    previous.forEach(text => {
      if (serialized.includes(text)) {
        throw new Error('submission screen leaked an earlier roast');
      }
    });
    if (serialized.includes('authorId')) {
      throw new Error('submission screen exposed author metadata');
    }
    const text = lines[index];
    byAuthor.set(player.id, text);
    session.submitRoast(player.id, text);
    index += 1;
  }
  return byAuthor;
}

function voteRound(session: AnonymousRoastSession, choiceFor: (voterId: string, entries: AnonymousRevealEntry[]) => string): void {
  session.unleashRoasts();
  if (session.getPhase() === 'REVEAL') {
    while (session.getNextAnonymousRoast()) {
      // Advance through the anonymous stack.
    }
    session.startVotingPhase();
  }
  while (session.getPhase() === 'VOTING_HANDOFF' || session.getPhase() === 'VOTING') {
    if (session.getPhase() === 'VOTING_HANDOFF') {
      session.readyToVote();
    }
    const view = session.snapshot();
    const voter = session.getCurrentPlayer();
    if (!voter || view.phase !== 'VOTING') {
      throw new Error('voting screen missing');
    }
    view.entries.forEach(entry => {
      const keys = Object.keys(entry).sort();
      if (keys.join() !== ['anonymousId', 'content', 'displayOrder'].sort().join()) {
        throw new Error('voting card exposed hidden fields');
      }
    });
    if (view.entries.length === 0) {
      session.passVote(voter.id);
    } else {
      session.submitVote(voter.id, choiceFor(voter.id, view.entries));
    }
  }
}

describe('roast prompts', () => {
  it('ships 35 friendly, 35 savage, and 30 uncensored prompts', () => {
    expect(ROAST_PROMPTS.length).toBe(100);
    expect(ROAST_PROMPTS.filter(prompt => prompt.difficulty === 'FRIENDLY').length).toBe(35);
    expect(ROAST_PROMPTS.filter(prompt => prompt.difficulty === 'SAVAGE').length).toBe(35);
    expect(ROAST_PROMPTS.filter(prompt => prompt.difficulty === 'UNCENSORED').length).toBe(30);
    expect(new Set(ROAST_PROMPTS.map(prompt => prompt.id)).size).toBe(100);
    expect(new Set(ROAST_PROMPTS.map(prompt => prompt.text)).size).toBe(100);
    expect(ROAST_PROMPTS[0].id).toBe('rp001');
    expect(ROAST_PROMPTS[0].text).toBe("What would this person's warning label say?");
  });
});

describe('fisherYatesShuffle', () => {
  it('copies the list and swaps with a Fisher-Yates pass', () => {
    const original = [1, 2, 3, 4];
    const shuffled = fisherYatesShuffle(original, () => 0);
    expect(original).toEqual([1, 2, 3, 4]);
    expect(shuffled).toEqual([2, 3, 4, 1]);
  });
});

describe('Anonymous Roast Battle', () => {
  it('rejects a short guest list, bad rounds, and empty styles', () => {
    expect(() => createGame(baseConfig({ players: players.slice(0, 2) }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 0 }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 21 }))).toThrow();
    expect(() => createGame(baseConfig({ difficulties: [] }))).toThrow();
  });

  it('keeps authors off the submission, reveal, and voting surfaces', () => {
    const session = createGame(baseConfig());
    const exposed = Object.getOwnPropertyNames(session)
      .map(name => {
        const value = (session as unknown as Record<string, unknown>)[name];
        if (typeof value === 'function') {
          return '';
        }
        return JSON.stringify(value) ?? '';
      })
      .join('');
    expect(exposed.includes('Ava')).toBe(false);
    expect(exposed.includes('authorId')).toBe(false);
    expect(JSON.stringify(session)).toBe('{}');
    expect(messageOf(() => session.getAnonymousSubmissions())).toBe('Anonymous roasts are not available yet');
    expect(messageOf(() => session.getRoundResults())).toBe('Authors stay hidden until every vote is locked');

    const byAuthor = writeRound(session, ['alpha', 'bravo', 'charlie']);
    const afterWrite = Object.getOwnPropertyNames(session)
      .map(name => {
        const value = (session as unknown as Record<string, unknown>)[name];
        if (typeof value === 'function') {
          return '';
        }
        return JSON.stringify(value) ?? '';
      })
      .join('');
    expect(afterWrite.includes('alpha')).toBe(false);
    expect(afterWrite.includes('p1')).toBe(false);
    expect(session.getPhase()).toBe('REVEAL_INTRO');
    const revealed = session.getAnonymousSubmissions();
    expect(revealed[0].content).toBe('bravo');
    expect(JSON.stringify(revealed).includes('p1')).toBe(false);
    expect(JSON.stringify(revealed).includes('authorId')).toBe(false);
    expect(JSON.stringify(revealed).includes('Ava')).toBe(false);
    revealed.forEach(entry => {
      expect(Object.keys(entry).sort()).toEqual(['anonymousId', 'content', 'displayOrder']);
    });

    session.unleashRoasts();
    const own = revealed.find(entry => entry.content === byAuthor.get('p1'));
    while (session.getNextAnonymousRoast()) {
      // Read every card before votes open.
    }
    session.startVotingPhase();
    session.readyToVote();
    const voter = session.getCurrentPlayer();
    expect(voter?.id).toBe('p1');
    expect(messageOf(() => session.submitVote('p2', own?.anonymousId ?? ''))).toBe('This vote belongs to someone else');
    expect(messageOf(() => session.submitVote('p1', own?.anonymousId ?? ''))).toBe('You cannot vote for your own roast');
  });

  it('maps a vote back to the writer after the shuffle', () => {
    const session = createGame(baseConfig());
    writeRound(session, ['alpha', 'bravo', 'charlie']);
    voteRound(session, (_voterId, entries) => {
      const preferred = entries.find(entry => entry.content === 'bravo');
      return (preferred ?? entries[0]).anonymousId;
    });
    expect(session.getPhase()).toBe('RESULTS');
    const results = session.getRoundResults();
    const winning = results.entries.find(entry => entry.content === 'bravo');
    expect(winning?.authorName).toBe('Leo');
    expect(winning?.votes).toBe(2);
    expect(winning?.points).toBe(3);
    expect(winning?.isWinner).toBe(true);
    const board = session.getLeaderboard();
    expect(board.find(entry => entry.name === 'Leo')?.score).toBe(3);
    expect(board.find(entry => entry.name === 'Mia')?.score).toBe(2);
    expect(board.find(entry => entry.name === 'Ava')?.score).toBe(1);
    const before = board.map(entry => entry.score);
    session.calculateRoundScores();
    expect(session.getLeaderboard().map(entry => entry.score)).toEqual(before);
  });

  it('shares first place when every roast receives the same votes', () => {
    const session = createGame(baseConfig());
    writeRound(session, ['alpha', 'bravo', 'charlie']);
    const plan: Record<string, string> = { p1: 'charlie', p2: 'alpha', p3: 'bravo' };
    voteRound(session, (voterId, entries) => {
      const match = entries.find(entry => entry.content === plan[voterId]);
      if (!match) {
        throw new Error('planned roast was missing');
      }
      return match.anonymousId;
    });
    const results = session.getRoundResults();
    expect(results.winnerNames.length).toBe(3);
    expect(session.getLeaderboard().every(entry => entry.score === 3)).toBe(true);
    expect(session.getLeaderboard().every(entry => entry.rank === 1)).toBe(true);
  });

  it('gives the guest no submission points when they are excluded', () => {
    const session = createGame(baseConfig({ guestCanSubmit: false, guestCanVote: false }));
    expect(session.snapshot().phase === 'ROUND_INTRO' && session.snapshot().phase).toBe('ROUND_INTRO');
    const intro = session.snapshot();
    if (intro.phase !== 'ROUND_INTRO') {
      throw new Error('expected the round intro');
    }
    expect(intro.guestName).toBe('Ava');
    expect(intro.guestCanSubmit).toBe(false);
    writeRound(session, ['from-leo', 'from-mia']);
    voteRound(session, (_voterId, entries) => entries[0].anonymousId);
    expect(session.getLeaderboard().find(entry => entry.name === 'Ava')?.score).toBe(0);
    expect(session.getLeaderboard().some(entry => entry.score > 0)).toBe(true);
  });

  it('hides author names when the house turns the reveal off', () => {
    const session = createGame(baseConfig({ revealIdentities: false }));
    writeRound(session, ['alpha', 'bravo', 'charlie']);
    voteRound(session, (_voterId, entries) => entries[0].anonymousId);
    const results = session.getRoundResults();
    expect(results.identitiesRevealed).toBe(false);
    expect(results.winnerNames.length).toBe(0);
    results.entries.forEach(entry => {
      expect(Object.keys(entry).includes('authorName')).toBe(false);
      expect(Object.keys(entry).includes('authorId')).toBe(false);
    });
    expect(session.getLeaderboard().some(entry => entry.score > 0)).toBe(true);
  });

  it('scores a fully skipped round as a wash and blocks blank roasts', () => {
    const session = createGame(baseConfig());
    session.beginRoasting();
    session.readyForSubmission();
    const writer = session.getCurrentPlayer();
    expect(messageOf(() => session.submitRoast(writer?.id ?? '', '   '))).toBe('Write a roast before submitting');
    expect(messageOf(() => session.submitRoast('outsider', 'nope'))).toBe('This roast belongs to someone else');
    expect(session.getPhase()).toBe('SUBMISSION');
    session.skipSubmission(writer?.id ?? '');
    while (session.getPhase() === 'SUBMISSION_HANDOFF') {
      session.readyForSubmission();
      session.skipSubmission(session.getCurrentPlayer()?.id ?? '');
    }
    expect(session.getPhase()).toBe('REVEAL_INTRO');
    session.unleashRoasts();
    expect(session.getPhase()).toBe('RESULTS');
    const results = session.getRoundResults();
    expect(results.entries.every(entry => entry.isSkipped && entry.points === 0)).toBe(true);
    expect(results.winnerNames.length).toBe(0);
  });

  it('moves to the champion screen, then deals a fresh game', () => {
    const session = createGame(baseConfig({ totalRounds: 1 }));
    writeRound(session, ['alpha', 'bravo', 'charlie']);
    voteRound(session, (_voterId, entries) => entries[0].anonymousId);
    session.nextRound();
    expect(session.isGameComplete()).toBe(true);
    const finale = session.snapshot();
    if (finale.phase !== 'GAME_OVER') {
      throw new Error('expected the champion screen');
    }
    expect(finale.guestHistory.length).toBe(1);
    expect(finale.winners.length).toBeGreaterThan(0);
    session.resetGame();
    expect(session.getPhase()).toBe('ROUND_INTRO');
    expect(session.isGameComplete()).toBe(false);
    expect(session.getLeaderboard().every(entry => entry.score === 0)).toBe(true);
  });

  it('chooses a new guest on the next round', () => {
    const session = createGame(baseConfig());
    writeRound(session, ['alpha', 'bravo', 'charlie']);
    voteRound(session, (_voterId, entries) => entries[0].anonymousId);
    session.nextRound();
    const intro = session.snapshot();
    if (intro.phase !== 'ROUND_INTRO') {
      throw new Error('expected the next round');
    }
    expect(intro.guestName).toBe('Leo');
    expect(intro.round).toBe(2);
  });

  it('refuses a second roast from the same author and a skipped vote that is not allowed', () => {
    const existing = createSubmission({
      id: 'sub-1',
      roundId: 'round-1',
      authorId: 'p1',
      content: 'taken',
      submittedAt: 1,
      isSkipped: false
    });
    expect(() => assertUniqueAuthor([existing], 'round-1', 'p1')).toThrow();
    const scored = scoreRound(
      [existing, { ...existing, id: 'sub-2', authorId: 'p2', content: 'other', isSkipped: true }],
      [{ voterId: 'p3', submissionId: 'sub-1', roundId: 'round-1' }],
      { winnerPoints: 3, secondPoints: 2, participationPoints: 1 }
    );
    expect(scored.find(row => row.submissionId === 'sub-2')?.points).toBe(0);
    expect(scored.find(row => row.submissionId === 'sub-1')?.isWinner).toBe(true);

    const quiet = createGame(baseConfig({ allowSkip: false }));
    quiet.beginRoasting();
    quiet.readyForSubmission();
    expect(messageOf(() => quiet.skipSubmission(quiet.getCurrentPlayer()?.id ?? ''))).toBe('Skipping is turned off for this game');
  });
});
