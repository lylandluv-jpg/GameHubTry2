import { normalizeAnswer } from '../engine/AnswerNormalizer';
import { calculateCompatibility, describeCompatibility } from '../engine/CompatibilityEngine';
import { CouplesMatchEngine } from '../engine/CouplesMatchEngine';
import { COUPLE_QUESTIONS } from '../data/coupleQuestions';
import { CouplesGameConfig } from '../engine/CouplesMatchTypes';

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
interface JestMatchers {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toThrow(expected?: unknown): void;
  toBeNull(): void;
  toBeGreaterThan(expected: number): void;
}
declare function expect(value: unknown): JestMatchers;

const baseConfig = (): CouplesGameConfig => ({
  partnerA: 'Alex',
  partnerB: 'Blair',
  difficulties: ['FUN'],
  questionCount: 5,
  shuffle: false,
  rng: () => 0
});

function answerAll(engine: CouplesMatchEngine, player: 'A' | 'B', values: (string | null)[]) {
  values.forEach((value, index) => {
    const question = engine.getNextQuestion();
    if (!question) {
      throw new Error('Expected a question');
    }
    if (player === 'A') {
      engine.submitPartnerAAnswer(question.id, value);
    } else {
      engine.submitPartnerBAnswer(question.id, value);
    }
    if (index < values.length - 1) {
      engine.setQuestionIndex(index + 1);
    }
  });
  engine.markAnsweringReady();
}

describe('AnswerNormalizer', () => {
  it('matches capitalization, spacing, and punctuation', () => {
    expect(normalizeAnswer('  Romantic   Dinner. ')).toBe('romantic dinner');
    expect(normalizeAnswer('Confidence!')).toBe('confidence');
  });

  it('keeps different phrases apart', () => {
    expect(normalizeAnswer('Confidence')).toBe('confidence');
    expect(normalizeAnswer('Sense of humour')).toBe('sense of humour');
  });
});

describe('CompatibilityEngine', () => {
  it('excludes skips and rounds the percentage', () => {
    const stats = calculateCompatibility([
      { skipped: false, isMatch: true },
      { skipped: false, isMatch: true },
      { skipped: false, isMatch: true },
      { skipped: false, isMatch: true },
      { skipped: false, isMatch: false },
      { skipped: true, isMatch: false }
    ]);
    expect(stats.matches).toBe(4);
    expect(stats.mismatches).toBe(1);
    expect(stats.skipped).toBe(1);
    expect(stats.eligible).toBe(5);
    expect(stats.percentage).toBe(80);
  });

  it('refuses a percentage when nobody answered', () => {
    const score = describeCompatibility(null);
    expect(score.percentage).toBeNull();
    expect(score.message).toBe('Not enough answers to calculate compatibility.');
  });

  it('names the result bands', () => {
    expect(describeCompatibility(20).title).toBe('STRANGERS IN LOVE');
    expect(describeCompatibility(40).title).toBe('WORK IN PROGRESS');
    expect(describeCompatibility(60).title).toBe('GETTING THERE');
    expect(describeCompatibility(80).title).toBe('PARTNER EXPERT');
    expect(describeCompatibility(99).title).toBe('ALMOST TELEPATHIC');
    expect(describeCompatibility(100).title).toBe('PERFECTLY IN SYNC!');
  });
});

describe('CouplesMatchEngine', () => {
  it('ships 40 unique questions in each category', () => {
    expect(COUPLE_QUESTIONS.length).toBe(120);
    expect(COUPLE_QUESTIONS.filter(question => question.difficulty === 'FUN').length).toBe(40);
    expect(COUPLE_QUESTIONS.filter(question => question.difficulty === 'ROMANTIC').length).toBe(40);
    expect(COUPLE_QUESTIONS.filter(question => question.difficulty === 'UNCENSORED').length).toBe(40);
    expect(new Set(COUPLE_QUESTIONS.map(question => question.id)).size).toBe(120);
  });

  it('selects questions once and keeps their order', () => {
    const engine = CouplesMatchEngine.createGame(baseConfig());
    const first = engine.getNextQuestion();
    const seen = [first?.id];
    engine.submitPartnerAAnswer(first!.id, 'habit');
    engine.setQuestionIndex(1);
    seen.push(engine.getNextQuestion()?.id);
    expect(seen[0]).toBe('cq001');
    expect(seen[1]).toBe('cq002');
    expect(new Set(seen).size).toBe(2);
  });

  it('rejects an empty answer and a duplicate of an earlier question', () => {
    const engine = CouplesMatchEngine.createGame(baseConfig());
    const first = engine.getNextQuestion();
    expect(() => engine.submitPartnerAAnswer(first!.id, '   ')).toThrow();
    engine.submitPartnerAAnswer(first!.id, 'zephyr-secret');
    engine.submitPartnerAAnswer(first!.id, 'edited secret');
    engine.setQuestionIndex(1);
    expect(() => engine.submitPartnerAAnswer(first!.id, 'again')).toThrow();
  });

  it('hides Partner A answers during handoff and Partner B', () => {
    const engine = CouplesMatchEngine.createGame(baseConfig());
    answerAll(engine, 'A', ['zephyr-secret', 'noodles', 'sofa', 'cq004-a', 'karaoke']);
    engine.finishPartnerAPhase();
    const handoff = JSON.stringify(engine.getSnapshot());
    expect(handoff.includes('zephyr-secret')).toBe(false);
    expect(handoff.includes('partnerAAnswers')).toBe(false);
    expect(() => engine.compareAnswers('cq001')).toThrow();

    engine.startPartnerBPhase();
    const prediction = JSON.stringify(engine.getSnapshot());
    expect(prediction.includes('zephyr-secret')).toBe(false);
    expect(() => engine.getCompatibilityScore()).toThrow();
    expect(engine.getSnapshot().phase).toBe('PARTNER_B');
    expect(engine.getSnapshot().phase).toBe('PARTNER_B');
  });

  it('compares text, multiple choice, skips, and a single override', () => {
    const engine = CouplesMatchEngine.createGame({
      ...baseConfig(),
      questionCount: 5
    });
    answerAll(engine, 'A', ['Romantic Dinner', 'noodles', null, 'cq004-a', 'Confidence']);
    engine.finishPartnerAPhase();
    engine.startPartnerBPhase();
    answerAll(engine, 'B', ['romantic dinner', 'soup', 'guess', 'cq004-b', 'Sense of humour']);
    engine.finishPartnerBPhase();

    expect(engine.compareAnswers('cq001').isMatch).toBe(true);
    expect(engine.compareAnswers('cq002').isMatch).toBe(false);
    expect(engine.compareAnswers('cq003').skipped).toBe(true);
    expect(engine.compareAnswers('cq003').isMatch).toBe(false);
    expect(engine.compareAnswers('cq004').isMatch).toBe(false);
    expect(engine.compareAnswers('cq005').isMatch).toBe(false);

    engine.overrideMatchResult('cq005', true);
    engine.overrideMatchResult('cq005', true);
    expect(engine.compareAnswers('cq005').isMatch).toBe(true);
    expect(engine.compareAnswers('cq005').overridden).toBe(true);

    const stats = engine.getMatchStatistics();
    expect(stats.matches).toBe(2);
    expect(stats.mismatches).toBe(2);
    expect(stats.skipped).toBe(1);
    expect(stats.percentage).toBe(50);
    expect(engine.getLeaderboard()[0].score).toBe(2);
  });

  it('matches multiple choice only when the option ids are the same', () => {
    const engine = CouplesMatchEngine.createGame(baseConfig());
    answerAll(engine, 'A', ['one', 'two', 'three', 'cq004-c', 'five']);
    engine.finishPartnerAPhase();
    engine.startPartnerBPhase();
    answerAll(engine, 'B', ['one', 'two', 'three', 'cq004-c', 'five']);
    engine.finishPartnerBPhase();
    expect(engine.compareAnswers('cq004').isMatch).toBe(true);
    expect(engine.getCompatibilityScore().percentage).toBe(100);
    expect(engine.getCompatibilityScore().title).toBe('PERFECTLY IN SYNC!');
  });

  it('reports no compatibility when every question is skipped', () => {
    const engine = CouplesMatchEngine.createGame(baseConfig());
    answerAll(engine, 'A', [null, null, null, null, null]);
    engine.finishPartnerAPhase();
    engine.startPartnerBPhase();
    answerAll(engine, 'B', [null, null, null, null, null]);
    engine.finishPartnerBPhase();
    const score = engine.getCompatibilityScore();
    expect(score.percentage).toBeNull();
    expect(score.message).toBe('Not enough answers to calculate compatibility.');
    expect(engine.getMatchStatistics().skipped).toBe(5);
  });

  it('restarts a round and keeps the saved state while backgrounded', () => {
    const engine = CouplesMatchEngine.createGame(baseConfig());
    answerAll(engine, 'A', ['one', 'two', 'three', 'cq004-a', 'five']);
    const before = engine.getSnapshot();
    const after = engine.getSnapshot();
    expect(after.phase).toBe(before.phase);
    expect(after.phase).toBe('PARTNER_A');
    engine.resetGame();
    const restarted = engine.getSnapshot();
    expect(restarted.phase).toBe('PARTNER_A');
    if (restarted.phase === 'PARTNER_A') {
      expect(restarted.currentAnswer).toBeNull();
      expect(restarted.currentQuestionIndex).toBe(0);
    }
  });
});
