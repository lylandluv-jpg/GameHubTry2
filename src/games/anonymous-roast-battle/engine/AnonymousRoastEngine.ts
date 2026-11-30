import { ROAST_PROMPTS } from '../data/roastPrompts';
import {
  assertUniqueAuthor,
  createSubmission,
  normalizeRoast
} from './AnonymousSubmissionEngine';
import {
  ballotForVoter,
  buildRevealLinks,
  createVote,
  RevealLink,
  toPublicEntry
} from './AnonymousVotingEngine';
import { randomIndex, Rng } from './FisherYates';
import { leaders, rankLeaderboard, scoreRound } from './RoastScoringEngine';
import {
  AnonymousRevealEntry,
  AnonymousSubmission,
  GuestHistoryEntry,
  LeaderboardEntry,
  MAX_CHARACTER_LIMIT,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_CHARACTER_LIMIT,
  MIN_PLAYERS,
  MIN_ROUNDS,
  PublicPlayer,
  RoastDifficulty,
  RoastGameConfig,
  RoastPhase,
  RoastPrompt,
  RoastSnapshot,
  RoastScoringRules,
  RoastVote,
  RevealedRoast,
  ROAST_DIFFICULTIES,
  RoundResults
} from './RoastTypes';

interface RoastPlayerState {
  id: string;
  name: string;
  score: number;
  winningRoasts: number;
}

interface RoastState {
  players: RoastPlayerState[];
  currentRound: number;
  totalRounds: number;
  guestOfHonorId: string;
  guestHistory: { round: number; playerId: string; name: string }[];
  phase: RoastPhase;
  prompt: RoastPrompt | null;
  usedPromptIds: string[];
  submissions: AnonymousSubmission[];
  revealLinks: RevealLink[];
  revealIndex: number;
  votes: RoastVote[];
  passes: string[];
  revealedAuthors: boolean;
  scoresApplied: boolean;
  submitterQueue: string[];
  voterQueue: string[];
  queueIndex: number;
  difficulties: RoastDifficulty[];
  characterLimit: number;
  allowSkip: boolean;
  guestCanVote: boolean;
  guestCanSubmit: boolean;
  revealIdentities: boolean;
  scoring: RoastScoringRules;
  rng: Rng;
  now: () => number;
  submissionCounter: number;
}

function assertBoolean(value: boolean, label: string): void {
  if (typeof value !== 'boolean') {
    throw new Error(`${label} needs a yes or no setting`);
  }
}

function assertConfig(config: RoastGameConfig): Omit<
  RoastState,
  'phase' | 'prompt' | 'usedPromptIds' | 'submissions' | 'revealLinks' | 'revealIndex' | 'votes' | 'passes' | 'revealedAuthors' | 'scoresApplied' | 'submitterQueue' | 'voterQueue' | 'queueIndex' | 'guestHistory' | 'currentRound' | 'guestOfHonorId' | 'submissionCounter'
> {
  if (!config.players || config.players.length < MIN_PLAYERS || config.players.length > MAX_PLAYERS) {
    throw new Error(`Anonymous Roast Battle needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
  }

  const players = config.players.map(player => ({
    id: player.id.trim(),
    name: player.name.trim(),
    score: 0,
    winningRoasts: 0
  }));

  if (players.some(player => !player.id || !player.name)) {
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

  if (!config.difficulties || config.difficulties.length === 0) {
    throw new Error('Select at least one roast style');
  }

  const difficulties = [...new Set(config.difficulties)];
  if (difficulties.some(difficulty => !ROAST_DIFFICULTIES.includes(difficulty))) {
    throw new Error('Unknown roast style');
  }

  if (
    !Number.isInteger(config.characterLimit)
    || config.characterLimit < MIN_CHARACTER_LIMIT
    || config.characterLimit > MAX_CHARACTER_LIMIT
  ) {
    throw new Error(`Character limit must be between ${MIN_CHARACTER_LIMIT} and ${MAX_CHARACTER_LIMIT}`);
  }

  assertBoolean(config.allowSkip, 'Skip');
  assertBoolean(config.guestCanVote, 'Guest voting');
  assertBoolean(config.guestCanSubmit, 'Guest submissions');
  assertBoolean(config.revealIdentities, 'Author reveal');

  const scoring = config.scoring;
  const points = [scoring?.winnerPoints, scoring?.secondPoints, scoring?.participationPoints];
  if (points.some(value => !Number.isInteger(value) || value < 0 || value > 20)) {
    throw new Error('Scoring values must be whole numbers from 0 to 20');
  }
  if (scoring.winnerPoints < scoring.secondPoints || scoring.secondPoints < scoring.participationPoints) {
    throw new Error('Winner points should be at least second place, and second at least the rest');
  }

  return {
    players,
    totalRounds: config.totalRounds,
    difficulties,
    characterLimit: config.characterLimit,
    allowSkip: config.allowSkip,
    guestCanVote: config.guestCanVote,
    guestCanSubmit: config.guestCanSubmit,
    revealIdentities: config.revealIdentities,
    scoring: {
      winnerPoints: scoring.winnerPoints,
      secondPoints: scoring.secondPoints,
      participationPoints: scoring.participationPoints
    },
    rng: config.rng ?? Math.random,
    now: config.now ?? Date.now
  };
}

function pickGuest(players: readonly RoastPlayerState[], history: readonly { playerId: string }[], rng: Rng): string {
  const lastId = history[history.length - 1]?.playerId;
  const withoutLast = players.filter(player => player.id !== lastId);
  const pool = withoutLast.length > 0 ? withoutLast : [...players];
  const fresh = pool.filter(player => !history.some(entry => entry.playerId === player.id));
  const choicePool = fresh.length > 0 ? fresh : pool;
  return choicePool[randomIndex(choicePool.length, rng)].id;
}

const vault = new WeakMap<AnonymousRoastSession, RoastState>();

function readState(session: AnonymousRoastSession): RoastState {
  const state = vault.get(session);
  if (!state) {
    throw new Error('This roast session is closed');
  }
  return state;
}

export class AnonymousRoastSession {
  private constructor(state: RoastState) {
    vault.set(this, state);
  }

  static create(config: RoastGameConfig): AnonymousRoastSession {
    const valid = assertConfig(config);
    const guestOfHonorId = pickGuest(valid.players, [], valid.rng);
    return new AnonymousRoastSession({
      ...valid,
      currentRound: 1,
      guestOfHonorId,
      guestHistory: [],
      phase: 'ROUND_INTRO',
      prompt: null,
      usedPromptIds: [],
      submissions: [],
      revealLinks: [],
      revealIndex: 0,
      votes: [],
      passes: [],
      revealedAuthors: false,
      scoresApplied: false,
      submitterQueue: [],
      voterQueue: [],
      queueIndex: 0,
      submissionCounter: 0
    });
  }

  getPhase(): RoastPhase {
    return readState(this).phase;
  }

  isGameComplete(): boolean {
    return readState(this).phase === 'GAME_OVER';
  }

  getLeaderboard(): LeaderboardEntry[] {
    return rankLeaderboard(readState(this).players);
  }

  getCurrentPlayer(): PublicPlayer | null {
    const id = this.#activeId();
    if (!id) {
      return null;
    }
    const player = this.#player(id);
    return { id: player.id, name: player.name };
  }

  selectGuestOfHonor(playerId: string): void {
    this.#assertPhase('ROUND_INTRO', 'The guest of honor is already locked for this round');
    if (!readState(this).players.some(player => player.id === playerId)) {
      throw new Error('That player is not in this game');
    }
    readState(this).guestOfHonorId = playerId;
  }

  selectRandomGuestOfHonor(): void {
    this.#assertPhase('ROUND_INTRO', 'The guest of honor is already locked for this round');
    readState(this).guestOfHonorId = pickGuest(
      readState(this).players,
      readState(this).guestHistory,
      readState(this).rng
    );
  }

  beginRoasting(): void {
    this.#assertPhase('ROUND_INTRO', 'The round has already started');
    const guest = this.#player(readState(this).guestOfHonorId);
    readState(this).prompt = this.#pickPrompt();
    readState(this).guestHistory.push({
      round: readState(this).currentRound,
      playerId: guest.id,
      name: guest.name
    });
    readState(this).submitterQueue = readState(this).players
      .filter(player => readState(this).guestCanSubmit || player.id !== guest.id)
      .map(player => player.id);
    if (readState(this).submitterQueue.length < 2) {
      throw new Error('At least two players need to write a roast');
    }
    readState(this).queueIndex = 0;
    readState(this).phase = 'SUBMISSION_HANDOFF';
  }

  readyForSubmission(): void {
    this.#assertPhase('SUBMISSION_HANDOFF', 'Pass the phone to the next writer first');
    readState(this).phase = 'SUBMISSION';
  }

  submitRoast(playerId: string, content: string): void {
    this.#writeSubmission(playerId, normalizeRoast(content, readState(this).characterLimit), false);
  }

  skipSubmission(playerId: string): void {
    if (!readState(this).allowSkip) {
      throw new Error('Skipping is turned off for this game');
    }
    this.#writeSubmission(playerId, '', true);
  }

  finishSubmissionPhase(): void {
    if (readState(this).phase !== 'SUBMISSION' && readState(this).phase !== 'SUBMISSION_HANDOFF') {
      throw new Error('The roasts are already sealed');
    }
    if (readState(this).submissions.length !== readState(this).submitterQueue.length) {
      throw new Error('Wait for every roast');
    }
    this.#sealSubmissions();
  }

  getAnonymousSubmissions(): AnonymousRevealEntry[] {
    if (
      readState(this).phase === 'ROUND_INTRO'
      || readState(this).phase === 'SUBMISSION_HANDOFF'
      || readState(this).phase === 'SUBMISSION'
    ) {
      throw new Error('Anonymous roasts are not available yet');
    }
    return readState(this).revealLinks.map(toPublicEntry);
  }

  unleashRoasts(): void {
    this.#assertPhase('REVEAL_INTRO', 'The roasts are not ready');
    if (readState(this).revealLinks.length === 0) {
      this.#enterResults();
      return;
    }
    readState(this).revealIndex = 0;
    readState(this).phase = 'REVEAL';
  }

  getNextAnonymousRoast(): AnonymousRevealEntry | null {
    this.#assertPhase('REVEAL', 'Reveal a roast before moving on');
    if (readState(this).revealIndex >= readState(this).revealLinks.length - 1) {
      return null;
    }
    readState(this).revealIndex += 1;
    return toPublicEntry(readState(this).revealLinks[readState(this).revealIndex]);
  }

  getPreviousAnonymousRoast(): AnonymousRevealEntry | null {
    this.#assertPhase('REVEAL', 'Reveal a roast before moving back');
    if (readState(this).revealIndex <= 0) {
      return null;
    }
    readState(this).revealIndex -= 1;
    return toPublicEntry(readState(this).revealLinks[readState(this).revealIndex]);
  }

  startVotingPhase(): void {
    this.#assertPhase('REVEAL', 'Read the roasts before voting');
    this.#openVoting();
  }

  getEligibleVoters(): PublicPlayer[] {
    if (
      readState(this).phase !== 'VOTING_HANDOFF'
      && readState(this).phase !== 'VOTING'
      && readState(this).phase !== 'RESULTS'
    ) {
      throw new Error('Voting has not started');
    }
    return readState(this).voterQueue.map(id => {
      const player = this.#player(id);
      return { id: player.id, name: player.name };
    });
  }

  readyToVote(): void {
    this.#assertPhase('VOTING_HANDOFF', 'Pass the phone to the next voter first');
    readState(this).phase = 'VOTING';
  }

  submitVote(voterId: string, anonymousSubmissionId: string): void {
    this.#assertPhase('VOTING', 'Cast your vote from the voting screen');
    const current = this.getCurrentPlayer();
    if (!current || current.id !== voterId) {
      throw new Error('This vote belongs to someone else');
    }
    const vote = createVote(
      voterId,
      anonymousSubmissionId,
      readState(this).revealLinks,
      readState(this).submissions,
      readState(this).votes,
      this.#roundId()
    );
    readState(this).votes = [...readState(this).votes, vote];
    this.#advanceVoter();
  }

  passVote(voterId: string): void {
    this.#assertPhase('VOTING', 'Cast your vote from the voting screen');
    const current = this.getCurrentPlayer();
    if (!current || current.id !== voterId) {
      throw new Error('This vote belongs to someone else');
    }
    if (ballotForVoter(readState(this).revealLinks, readState(this).submissions, voterId).length > 0) {
      throw new Error('Choose a roast before locking your vote');
    }
    if (readState(this).passes.includes(voterId) || readState(this).votes.some(vote => vote.voterId === voterId)) {
      throw new Error('You already voted this round');
    }
    readState(this).passes = [...readState(this).passes, voterId];
    this.#advanceVoter();
  }

  finishVotingPhase(): void {
    if (readState(this).phase !== 'VOTING' && readState(this).phase !== 'VOTING_HANDOFF') {
      throw new Error('Voting is not open');
    }
    if (!this.#votingComplete()) {
      throw new Error('Wait for every vote');
    }
    this.#enterResults();
  }

  revealAuthors(): void {
    if (readState(this).phase !== 'RESULTS' && readState(this).phase !== 'GAME_OVER') {
      throw new Error('Authors stay hidden until every vote is locked');
    }
    readState(this).revealedAuthors = true;
  }

  calculateRoundScores(): void {
    if (readState(this).phase !== 'RESULTS') {
      throw new Error('Score the round after voting ends');
    }
    this.#applyScores();
  }

  getRoundResults(): RoundResults {
    if (!readState(this).revealedAuthors || readState(this).phase !== 'RESULTS') {
      throw new Error('Authors stay hidden until every vote is locked');
    }

    const scored = scoreRound(readState(this).submissions, readState(this).votes, readState(this).scoring);
    const entries: RevealedRoast[] = scored.map(row => {
      const submission = readState(this).submissions.find(item => item.id === row.submissionId);
      const link = readState(this).revealLinks.find(item => item.submissionId === row.submissionId);
      const author = this.#player(row.authorId);
      const entry = {
        anonymousId: link?.anonymousId ?? `skipped-${row.submissionId}`,
        content: submission?.isSkipped ? '' : submission?.content ?? '',
        displayOrder: link?.displayOrder ?? 0,
        votes: row.votes,
        points: row.points,
        isWinner: row.isWinner,
        isSkipped: row.isSkipped
      };
      if (!readState(this).revealIdentities) {
        return entry;
      }
      return {
        ...entry,
        authorId: author.id,
        authorName: author.name
      };
    }).sort((left, right) => right.votes - left.votes || left.displayOrder - right.displayOrder);

    const winnerNames = readState(this).revealIdentities
      ? [...new Set(entries.flatMap(entry => (
        entry.isWinner && entry.authorName ? [entry.authorName] : []
      )))]
      : [];

    return {
      round: readState(this).currentRound,
      totalRounds: readState(this).totalRounds,
      guestName: this.#player(readState(this).guestOfHonorId).name,
      promptText: readState(this).prompt?.text ?? '',
      identitiesRevealed: readState(this).revealIdentities,
      entries,
      winnerNames,
      leaderboard: this.getLeaderboard()
    };
  }

  nextRound(): void {
    this.#assertPhase('RESULTS', 'Finish this round before moving on');
    if (readState(this).currentRound >= readState(this).totalRounds) {
      this.#clearRound();
      readState(this).phase = 'GAME_OVER';
      return;
    }
    readState(this).currentRound += 1;
    this.#clearRound();
    readState(this).guestOfHonorId = pickGuest(
      readState(this).players,
      readState(this).guestHistory,
      readState(this).rng
    );
    readState(this).phase = 'ROUND_INTRO';
  }

  resetGame(): void {
    readState(this).players.forEach(player => {
      player.score = 0;
      player.winningRoasts = 0;
    });
    readState(this).currentRound = 1;
    readState(this).guestHistory = [];
    readState(this).usedPromptIds = [];
    this.#clearRound();
    readState(this).guestOfHonorId = pickGuest(readState(this).players, [], readState(this).rng);
    readState(this).phase = 'ROUND_INTRO';
  }

  snapshot(): RoastSnapshot {
    const round = readState(this).currentRound;
    const totalRounds = readState(this).totalRounds;

    switch (readState(this).phase) {
      case 'ROUND_INTRO': {
        const guest = this.#player(readState(this).guestOfHonorId);
        return {
          phase: 'ROUND_INTRO',
          round,
          totalRounds,
          players: readState(this).players.map(player => ({ id: player.id, name: player.name })),
          guestId: guest.id,
          guestName: guest.name,
          guestCanSubmit: readState(this).guestCanSubmit,
          guestCanVote: readState(this).guestCanVote,
          standings: this.getLeaderboard().map(entry => ({ name: entry.name, score: entry.score }))
        };
      }
      case 'SUBMISSION_HANDOFF': {
        const player = this.#requireCurrent();
        return {
          phase: 'SUBMISSION_HANDOFF',
          playerId: player.id,
          playerName: player.name,
          round,
          totalRounds,
          position: readState(this).queueIndex + 1,
          totalSubmitters: readState(this).submitterQueue.length,
          guestName: this.#player(readState(this).guestOfHonorId).name
        };
      }
      case 'SUBMISSION': {
        const player = this.#requireCurrent();
        return {
          phase: 'SUBMISSION',
          playerId: player.id,
          playerName: player.name,
          guestName: this.#player(readState(this).guestOfHonorId).name,
          round,
          totalRounds,
          promptText: readState(this).prompt?.text ?? '',
          characterLimit: readState(this).characterLimit,
          allowSkip: readState(this).allowSkip
        };
      }
      case 'REVEAL_INTRO':
        return {
          phase: 'REVEAL_INTRO',
          round,
          totalRounds,
          count: readState(this).revealLinks.length,
          promptText: readState(this).prompt?.text ?? ''
        };
      case 'REVEAL':
        return {
          phase: 'REVEAL',
          round,
          totalRounds,
          entry: toPublicEntry(readState(this).revealLinks[readState(this).revealIndex]),
          index: readState(this).revealIndex,
          total: readState(this).revealLinks.length,
          promptText: readState(this).prompt?.text ?? '',
          heated: readState(this).prompt?.difficulty !== 'FRIENDLY'
        };
      case 'VOTING_HANDOFF': {
        const player = this.#requireCurrent();
        return {
          phase: 'VOTING_HANDOFF',
          playerId: player.id,
          playerName: player.name,
          round,
          totalRounds,
          position: readState(this).queueIndex + 1,
          totalVoters: readState(this).voterQueue.length
        };
      }
      case 'VOTING': {
        const player = this.#requireCurrent();
        return {
          phase: 'VOTING',
          voterId: player.id,
          voterName: player.name,
          round,
          totalRounds,
          entries: ballotForVoter(readState(this).revealLinks, readState(this).submissions, player.id)
        };
      }
      case 'RESULTS':
        return {
          phase: 'RESULTS',
          ...this.getRoundResults()
        };
      case 'GAME_OVER':
        return {
          phase: 'GAME_OVER',
          winners: leaders(this.getLeaderboard()),
          leaderboard: this.getLeaderboard(),
          guestHistory: this.#publicHistory()
        };
      default:
        return this.#unexpected();
    }
  }

  #unexpected(): never {
    throw new Error('The roast got lost between rounds');
  }

  #roundId(): string {
    return `round-${readState(this).currentRound}`;
  }

  #assertPhase(phase: RoastPhase, message: string): void {
    if (readState(this).phase !== phase) {
      throw new Error(message);
    }
  }

  #player(playerId: string): RoastPlayerState {
    const player = readState(this).players.find(item => item.id === playerId);
    if (!player) {
      throw new Error('That player is not in this game');
    }
    return player;
  }

  #activeId(): string | null {
    if (readState(this).phase === 'SUBMISSION_HANDOFF' || readState(this).phase === 'SUBMISSION') {
      return readState(this).submitterQueue[readState(this).queueIndex] ?? null;
    }
    if (readState(this).phase === 'VOTING_HANDOFF' || readState(this).phase === 'VOTING') {
      return readState(this).voterQueue[readState(this).queueIndex] ?? null;
    }
    return null;
  }

  #requireCurrent(): PublicPlayer {
    const player = this.getCurrentPlayer();
    if (!player) {
      throw new Error('Nobody is holding the phone');
    }
    return player;
  }

  #pickPrompt(): RoastPrompt {
    const matches = (respectUsed: boolean) => ROAST_PROMPTS.filter(prompt => {
      if (!readState(this).difficulties.includes(prompt.difficulty)) {
        return false;
      }
      if (respectUsed && readState(this).usedPromptIds.includes(prompt.id)) {
        return false;
      }
      return true;
    });

    let pool = matches(true);
    if (pool.length === 0) {
      readState(this).usedPromptIds = [];
      pool = matches(false);
    }
    if (pool.length === 0) {
      throw new Error('No prompts match the selected styles');
    }

    const prompt = pool[randomIndex(pool.length, readState(this).rng)];
    readState(this).usedPromptIds = [...readState(this).usedPromptIds, prompt.id];
    return prompt;
  }

  #writeSubmission(playerId: string, content: string, isSkipped: boolean): void {
    this.#assertPhase('SUBMISSION', 'Pass the phone and tap ready before writing');
    const current = this.getCurrentPlayer();
    if (!current || current.id !== playerId) {
      throw new Error('This roast belongs to someone else');
    }
    const roundId = this.#roundId();
    assertUniqueAuthor(readState(this).submissions, roundId, playerId);
    readState(this).submissionCounter += 1;
    const submission = createSubmission({
      id: `sub-${readState(this).currentRound}-${readState(this).submissionCounter}`,
      roundId,
      authorId: playerId,
      content,
      submittedAt: readState(this).now(),
      isSkipped
    });
    readState(this).submissions = [...readState(this).submissions, submission];
    this.#advanceSubmitter();
  }

  #advanceSubmitter(): void {
    const next = readState(this).queueIndex + 1;
    if (next >= readState(this).submitterQueue.length) {
      this.#sealSubmissions();
      return;
    }
    readState(this).queueIndex = next;
    readState(this).phase = 'SUBMISSION_HANDOFF';
  }

  #sealSubmissions(): void {
    readState(this).revealLinks = buildRevealLinks(
      readState(this).submissions,
      readState(this).currentRound,
      readState(this).rng
    );
    readState(this).revealIndex = 0;
    readState(this).phase = 'REVEAL_INTRO';
  }

  #openVoting(): void {
    if (readState(this).revealLinks.length === 0) {
      this.#enterResults();
      return;
    }
    readState(this).voterQueue = readState(this).players
      .filter(player => readState(this).guestCanVote || player.id !== readState(this).guestOfHonorId)
      .map(player => player.id);
    if (readState(this).voterQueue.length === 0) {
      this.#enterResults();
      return;
    }
    readState(this).queueIndex = 0;
    readState(this).phase = 'VOTING_HANDOFF';
  }

  #advanceVoter(): void {
    const next = readState(this).queueIndex + 1;
    if (next >= readState(this).voterQueue.length) {
      this.#enterResults();
      return;
    }
    readState(this).queueIndex = next;
    readState(this).phase = 'VOTING_HANDOFF';
  }

  #votingComplete(): boolean {
    return readState(this).voterQueue.every(voterId => (
      readState(this).passes.includes(voterId)
      || readState(this).votes.some(vote => vote.voterId === voterId)
    ));
  }

  #enterResults(): void {
    readState(this).revealedAuthors = true;
    readState(this).phase = 'RESULTS';
    this.#applyScores();
  }

  #applyScores(): void {
    if (readState(this).scoresApplied) {
      return;
    }
    const scored = scoreRound(readState(this).submissions, readState(this).votes, readState(this).scoring);
    scored.forEach(row => {
      const player = this.#player(row.authorId);
      player.score += row.points;
      if (row.isWinner) {
        player.winningRoasts += 1;
      }
    });
    readState(this).scoresApplied = true;
  }

  #clearRound(): void {
    readState(this).prompt = null;
    readState(this).submissions = [];
    readState(this).revealLinks = [];
    readState(this).revealIndex = 0;
    readState(this).votes = [];
    readState(this).passes = [];
    readState(this).revealedAuthors = false;
    readState(this).scoresApplied = false;
    readState(this).submitterQueue = [];
    readState(this).voterQueue = [];
    readState(this).queueIndex = 0;
  }

  #publicHistory(): GuestHistoryEntry[] {
    return readState(this).guestHistory.map(entry => ({
      round: entry.round,
      name: entry.name
    }));
  }
}

export function createGame(config: RoastGameConfig): AnonymousRoastSession {
  return AnonymousRoastSession.create(config);
}
