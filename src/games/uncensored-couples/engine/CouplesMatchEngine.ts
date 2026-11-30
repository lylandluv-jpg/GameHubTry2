import { questionsFor } from '../data/coupleQuestions';
import { answersMatchText } from './AnswerNormalizer';
import { calculateCompatibility, describeCompatibility } from './CompatibilityEngine';
import {
  AnswerComparison,
  AnsweringSnapshot,
  AnsweringStatus,
  CouplesGameConfig,
  CouplesSnapshot,
  CoupleDifficulty,
  CoupleQuestion,
  DIFFICULTY_ORDER,
  EnginePhase,
  HandoffSnapshot,
  LeaderboardEntry,
  MAX_QUESTION_COUNT,
  MIN_QUESTION_COUNT,
  MatchStatistics,
  ResolvedCouplesConfig,
  RevealSnapshot,
  StoredAnswer
} from './CouplesMatchTypes';

const PRIVACY_MESSAGE = 'Partner A answers stay hidden until both of you have finished';

function defaultRng(): number {
  return Math.random();
}

function shuffleQuestions(questions: CoupleQuestion[], rng: () => number): CoupleQuestion[] {
  const copy = [...questions];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swapIndex];
    copy[swapIndex] = current;
  }
  return copy;
}

export function selectCoupleQuestions(
  pool: CoupleQuestion[],
  difficulties: CoupleDifficulty[],
  questionCount: number,
  shuffle: boolean,
  rng: () => number
): CoupleQuestion[] {
  const allowed = new Set(difficulties);
  const filtered = pool.filter(question => allowed.has(question.difficulty));
  if (filtered.length < questionCount) {
    throw new Error(`Only ${filtered.length} questions are available for this selection`);
  }
  const ordered = shuffle ? shuffleQuestions(filtered, rng) : filtered;
  return ordered.slice(0, questionCount).map(question => ({
    ...question,
    options: question.options?.map(option => ({ ...option }))
  }));
}

function cleanName(value: string, label: string): string {
  const name = value.trim();
  if (!name) {
    throw new Error(`${label} needs a name`);
  }
  if (name.length > 40) {
    throw new Error(`${label} must be 40 characters or fewer`);
  }
  return name;
}

function resolveConfig(config: CouplesGameConfig): ResolvedCouplesConfig {
  const difficulties = DIFFICULTY_ORDER.filter(difficulty => config.difficulties.includes(difficulty));
  if (difficulties.length === 0) {
    throw new Error('Select at least one category');
  }
  if (!Number.isInteger(config.questionCount)) {
    throw new Error('Question count must be a whole number');
  }
  if (config.questionCount < MIN_QUESTION_COUNT || config.questionCount > MAX_QUESTION_COUNT) {
    throw new Error(`Choose between ${MIN_QUESTION_COUNT} and ${MAX_QUESTION_COUNT} questions`);
  }

  return {
    partnerA: cleanName(config.partnerA, 'Partner A'),
    partnerB: cleanName(config.partnerB, 'Partner B'),
    difficulties,
    questionCount: config.questionCount,
    shuffle: config.shuffle !== false,
    allowSkip: config.allowSkip !== false,
    allowManualOverride: config.allowManualOverride !== false,
    showDetailedResults: config.showDetailedResults !== false,
    soundEnabled: config.soundEnabled !== false,
    hapticsEnabled: config.hapticsEnabled !== false,
    rng: config.rng ?? defaultRng
  };
}

function emptyMaps(): Record<string, StoredAnswer> {
  return {};
}

export class CouplesMatchEngine {
  private config: ResolvedCouplesConfig;

  private questions: CoupleQuestion[];

  private partnerAAnswers: Record<string, StoredAnswer> = emptyMaps();

  private partnerBAnswers: Record<string, StoredAnswer> = emptyMaps();

  private overrides: Record<string, boolean> = {};

  private phase: EnginePhase = 'PARTNER_A';

  private status: AnsweringStatus = 'ANSWERING';

  private currentQuestionIndex = 0;

  private revealQuestionIndex = 0;

  private constructor(config: ResolvedCouplesConfig, questions: CoupleQuestion[]) {
    this.config = config;
    this.questions = questions;
  }

  static createGame(config: CouplesGameConfig): CouplesMatchEngine {
    const resolved = resolveConfig(config);
    const questions = selectCoupleQuestions(
      questionsFor(resolved.difficulties),
      resolved.difficulties,
      resolved.questionCount,
      resolved.shuffle,
      resolved.rng
    );
    return new CouplesMatchEngine(resolved, questions);
  }

  getNextQuestion(): CoupleQuestion | null {
    if (this.phase !== 'PARTNER_A' && this.phase !== 'PARTNER_B') {
      return null;
    }
    if (this.status !== 'ANSWERING') {
      return null;
    }
    return this.questions[this.currentQuestionIndex] ?? null;
  }

  submitPartnerAAnswer(questionId: string, answer: string | null): void {
    this.submit('PARTNER_A', questionId, answer);
  }

  finishPartnerAPhase(): void {
    if (this.phase !== 'PARTNER_A') {
      throw new Error(`finishPartnerAPhase is not available during ${this.phase}`);
    }
    this.assertAllAnswered(this.partnerAAnswers, 'Partner A');
    this.phase = 'HANDOFF';
    this.status = 'ANSWERING';
  }

  startPartnerBPhase(): void {
    if (this.phase !== 'HANDOFF') {
      throw new Error(PRIVACY_MESSAGE);
    }
    this.phase = 'PARTNER_B';
    this.status = 'ANSWERING';
    this.currentQuestionIndex = 0;
  }

  submitPartnerBAnswer(questionId: string, answer: string | null): void {
    this.submit('PARTNER_B', questionId, answer);
  }

  finishPartnerBPhase(): void {
    if (this.phase !== 'PARTNER_B') {
      throw new Error(`finishPartnerBPhase is not available during ${this.phase}`);
    }
    this.assertAllAnswered(this.partnerBAnswers, 'Partner B');
    this.phase = 'REVEAL';
    this.revealQuestionIndex = 0;
    this.status = 'ANSWERING';
  }

  compareAnswers(questionId: string): AnswerComparison {
    this.assertRevealAccess();
    return this.buildComparison(questionId);
  }

  overrideMatchResult(questionId: string, isMatch: boolean): void {
    this.assertRevealAccess();
    if (!this.config.allowManualOverride) {
      throw new Error('Manual match override is turned off');
    }
    const comparison = this.buildComparison(questionId);
    if (comparison.skipped) {
      throw new Error('Skipped questions cannot be overridden');
    }
    this.overrides[questionId] = isMatch;
  }

  getCompatibilityScore() {
    this.assertRevealAccess();
    return describeCompatibility(this.getMatchStatistics().percentage);
  }

  getMatchStatistics(): MatchStatistics {
    this.assertRevealAccess();
    return calculateCompatibility(
      this.questions.map(question => {
        const comparison = this.buildComparison(question.id);
        return { skipped: comparison.skipped, isMatch: comparison.isMatch };
      })
    );
  }

  getLeaderboard(): LeaderboardEntry[] {
    const stats = this.getMatchStatistics();
    return [
      {
        rank: 1,
        name: `${this.config.partnerA} & ${this.config.partnerB}`,
        score: stats.matches,
        compatibility: stats.percentage
      }
    ];
  }

  resetGame(): void {
    this.questions = selectCoupleQuestions(
      questionsFor(this.config.difficulties),
      this.config.difficulties,
      this.config.questionCount,
      this.config.shuffle,
      this.config.rng
    );
    this.partnerAAnswers = emptyMaps();
    this.partnerBAnswers = emptyMaps();
    this.overrides = {};
    this.phase = 'PARTNER_A';
    this.status = 'ANSWERING';
    this.currentQuestionIndex = 0;
    this.revealQuestionIndex = 0;
  }

  setQuestionIndex(index: number): void {
    if (this.phase !== 'PARTNER_A' && this.phase !== 'PARTNER_B') {
      throw new Error('Questions can only change during an answering phase');
    }
    if (this.status !== 'ANSWERING') {
      throw new Error('Reopen answers before changing questions');
    }
    if (!Number.isInteger(index) || index < 0 || index >= this.questions.length) {
      throw new Error('That question is outside this round');
    }
    if (index > this.currentQuestionIndex) {
      const answers = this.activeAnswers();
      for (let cursor = 0; cursor < index; cursor += 1) {
        if (!answers[this.questions[cursor].id]) {
          throw new Error('Answer the current question before changing questions');
        }
      }
    }
    this.currentQuestionIndex = index;
  }

  markAnsweringReady(): void {
    if (this.phase !== 'PARTNER_A' && this.phase !== 'PARTNER_B') {
      throw new Error('Only an answering phase can be locked');
    }
    this.assertAllAnswered(
      this.activeAnswers(),
      this.phase === 'PARTNER_A' ? 'Partner A' : 'Partner B'
    );
    this.status = 'READY';
  }

  reopenAnswering(): void {
    if (this.phase !== 'PARTNER_A' && this.phase !== 'PARTNER_B') {
      throw new Error('Only an answering phase can be reopened');
    }
    this.status = 'ANSWERING';
    this.currentQuestionIndex = this.questions.length - 1;
  }

  nextReveal(): void {
    if (this.phase === 'RESULTS') {
      return;
    }
    if (this.phase !== 'REVEAL') {
      throw new Error(PRIVACY_MESSAGE);
    }
    if (this.revealQuestionIndex < this.questions.length - 1) {
      this.revealQuestionIndex += 1;
      return;
    }
    this.phase = 'RESULTS';
  }

  previousReveal(): void {
    if (this.phase === 'RESULTS') {
      this.phase = 'REVEAL';
      this.revealQuestionIndex = this.questions.length - 1;
      return;
    }
    if (this.phase !== 'REVEAL') {
      throw new Error(PRIVACY_MESSAGE);
    }
    if (this.revealQuestionIndex > 0) {
      this.revealQuestionIndex -= 1;
    }
  }

  getSnapshot(): CouplesSnapshot {
    if (this.phase === 'HANDOFF') {
      return this.handoffSnapshot();
    }
    if (this.phase === 'REVEAL' || this.phase === 'RESULTS') {
      return this.revealSnapshot();
    }
    return this.answeringSnapshot();
  }

  private submit(phase: 'PARTNER_A' | 'PARTNER_B', questionId: string, answer: string | null): void {
    if (this.phase !== phase) {
      throw new Error(this.phase === 'PARTNER_B' || phase === 'PARTNER_A'
        ? `That answer belongs to a different phase`
        : PRIVACY_MESSAGE);
    }
    if (this.status !== 'ANSWERING') {
      throw new Error('Reopen answers before changing a response');
    }
    const current = this.getNextQuestion();
    if (!current || current.id !== questionId) {
      throw new Error('Answer the current question before changing questions');
    }

    const stored = this.parseAnswer(current, answer);
    const answers = phase === 'PARTNER_A' ? this.partnerAAnswers : this.partnerBAnswers;
    answers[questionId] = stored;
  }

  private parseAnswer(question: CoupleQuestion, answer: string | null): StoredAnswer {
    if (answer === null) {
      if (!this.config.allowSkip) {
        throw new Error('Skipping is turned off for this game');
      }
      return { skipped: true, optionId: null, text: null };
    }

    const trimmed = answer.trim();
    if (!trimmed) {
      throw new Error('Enter an answer or skip the question');
    }

    const option = question.options?.find(item => item.id === trimmed);
    if (option) {
      return { skipped: false, optionId: option.id, text: null };
    }

    return { skipped: false, optionId: null, text: trimmed };
  }

  private activeAnswers(): Record<string, StoredAnswer> {
    return this.phase === 'PARTNER_B' ? this.partnerBAnswers : this.partnerAAnswers;
  }

  private assertAllAnswered(answers: Record<string, StoredAnswer>, label: string): void {
    const missing = this.questions.some(question => !answers[question.id]);
    if (missing) {
      throw new Error(`${label} still has unanswered questions`);
    }
  }

  private assertRevealAccess(): void {
    if (this.phase !== 'REVEAL' && this.phase !== 'RESULTS') {
      throw new Error(PRIVACY_MESSAGE);
    }
  }

  private displayOf(question: CoupleQuestion, answer: StoredAnswer | undefined): string | null {
    if (!answer || answer.skipped) {
      return null;
    }
    if (answer.optionId) {
      return question.options?.find(option => option.id === answer.optionId)?.label ?? null;
    }
    return answer.text;
  }

  private buildComparison(questionId: string): AnswerComparison {
    const question = this.questions.find(item => item.id === questionId);
    if (!question) {
      throw new Error('That question is not in this game');
    }
    const partnerA = this.partnerAAnswers[questionId];
    const partnerB = this.partnerBAnswers[questionId];
    if (!partnerA || !partnerB) {
      throw new Error('Both players need an answer before this can be compared');
    }

    const skipped = partnerA.skipped || partnerB.skipped;
    let isMatch = false;
    if (!skipped) {
      if (partnerA.optionId && partnerB.optionId) {
        isMatch = partnerA.optionId === partnerB.optionId;
      } else if (!partnerA.optionId && !partnerB.optionId) {
        isMatch = answersMatchText(partnerA.text ?? '', partnerB.text ?? '');
      }
    }

    const overridden = Object.prototype.hasOwnProperty.call(this.overrides, questionId);
    if (overridden && !skipped) {
      isMatch = this.overrides[questionId];
    }

    return {
      questionId,
      question,
      partnerADisplay: this.displayOf(question, partnerA),
      partnerBDisplay: this.displayOf(question, partnerB),
      skipped,
      isMatch,
      overridden
    };
  }

  private answeringSnapshot(): AnsweringSnapshot {
    const currentQuestion = this.getNextQuestion();
    const answers = this.activeAnswers();
    const currentAnswer = currentQuestion ? answers[currentQuestion.id] ?? null : null;
    return {
      phase: this.phase as 'PARTNER_A' | 'PARTNER_B',
      status: this.status,
      partnerAName: this.config.partnerA,
      partnerBName: this.config.partnerB,
      questionCount: this.questions.length,
      currentQuestionIndex: this.currentQuestionIndex,
      currentQuestion: currentQuestion
        ? {
          ...currentQuestion,
          options: currentQuestion.options?.map(option => ({ ...option }))
        }
        : null,
      currentAnswer: currentAnswer ? { ...currentAnswer } : null,
      allowSkip: this.config.allowSkip,
      allowManualOverride: this.config.allowManualOverride,
      showDetailedResults: this.config.showDetailedResults,
      soundEnabled: this.config.soundEnabled,
      hapticsEnabled: this.config.hapticsEnabled,
      difficulties: [...this.config.difficulties]
    };
  }

  private handoffSnapshot(): HandoffSnapshot {
    return {
      phase: 'HANDOFF',
      partnerAName: this.config.partnerA,
      partnerBName: this.config.partnerB,
      questionCount: this.questions.length,
      soundEnabled: this.config.soundEnabled,
      hapticsEnabled: this.config.hapticsEnabled
    };
  }

  private revealSnapshot(): RevealSnapshot {
    const comparisons = this.questions.map(question => this.buildComparison(question.id));
    const statistics = calculateCompatibility(
      comparisons.map(comparison => ({
        skipped: comparison.skipped,
        isMatch: comparison.isMatch
      }))
    );
    const compatibility = describeCompatibility(statistics.percentage);
    const current = this.phase === 'REVEAL' ? comparisons[this.revealQuestionIndex] ?? null : null;
    return {
      phase: this.phase as 'REVEAL' | 'RESULTS',
      partnerAName: this.config.partnerA,
      partnerBName: this.config.partnerB,
      questionCount: this.questions.length,
      revealQuestionIndex: this.revealQuestionIndex,
      currentComparison: current,
      comparisons,
      statistics,
      compatibility,
      leaderboard: [
        {
          rank: 1,
          name: `${this.config.partnerA} & ${this.config.partnerB}`,
          score: statistics.matches,
          compatibility: statistics.percentage
        }
      ],
      allowManualOverride: this.config.allowManualOverride,
      showDetailedResults: this.config.showDetailedResults,
      soundEnabled: this.config.soundEnabled,
      hapticsEnabled: this.config.hapticsEnabled,
      streak: this.streakEndingAt(comparisons, this.revealQuestionIndex)
    };
  }

  private streakEndingAt(comparisons: AnswerComparison[], index: number): number {
    let streak = 0;
    for (let cursor = index; cursor >= 0; cursor -= 1) {
      const comparison = comparisons[cursor];
      if (!comparison || comparison.skipped || !comparison.isMatch) {
        break;
      }
      streak += 1;
    }
    return streak;
  }
}
