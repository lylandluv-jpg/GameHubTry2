import { CHALLENGES } from '../challenges';
import {
  acceptChallenge,
  advanceRound,
  assignChallenge,
  createGame,
  finishChallenge,
  getCurrentPlayer,
  getGameProgress,
  getLeaderboard,
  getWinners,
  isGameComplete,
  resetGame,
  resolveMismatch,
  revealTile
} from '../MatchingTilesEngine';
import { MatchingTilesState } from '../MatchingTilesTypes';

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
interface JestMatchers {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toThrow(expected?: unknown): void;
  toBeGreaterThan(expected: number): void;
  toBeNull(): void;
}
declare function expect(value: unknown): JestMatchers;

const players = [
  { id: 'p1', name: 'Ava' },
  { id: 'p2', name: 'Leo' }
];

const stableRng = () => 0.999;

function baseGame(pairCount = 6) {
  return createGame({
    players,
    pairCount,
    difficulties: ['FLIRTY'],
    rng: stableRng
  });
}

function openTiles(state: MatchingTilesState, pairId: string) {
  return state.tiles.filter(tile => tile.pairId === pairId && !tile.matched);
}

function matchPair(state: MatchingTilesState, pairId: string) {
  const [first, second] = openTiles(state, pairId);
  const selected = revealTile(state, first.id);
  return revealTile(selected, second.id);
}

function mismatch(state: MatchingTilesState) {
  const open = state.tiles.filter(tile => !tile.matched);
  const first = open[0];
  const second = open.find(tile => tile.pairId !== first.pairId);
  if (!second) {
    throw new Error('No mismatch available');
  }
  const checking = revealTile(revealTile(state, first.id), second.id);
  return resolveMismatch(checking);
}

describe('MatchingTilesEngine', () => {
  it('builds unique tiles with exactly two copies of each pair', () => {
    const state = baseGame(8);
    const ids = state.tiles.map(tile => tile.id);
    expect(new Set(ids).size).toBe(16);
    const counts = new Map<string, number>();
    state.tiles.forEach(tile => {
      counts.set(tile.pairId, (counts.get(tile.pairId) ?? 0) + 1);
    });
    expect(counts.size).toBe(8);
    counts.forEach(count => expect(count).toBe(2));
  });

  it('rejects a game with fewer than two players', () => {
    expect(() => createGame({
      players: [{ id: 'solo', name: 'Solo' }],
      pairCount: 8,
      difficulties: ['FLIRTY']
    })).toThrow(/two players/i);
  });

  it('ignores selecting the same tile twice and tiles during a check', () => {
    const start = baseGame();
    const firstId = start.tiles[0].id;
    const once = revealTile(start, firstId);
    expect(revealTile(once, firstId)).toBe(once);

    const other = start.tiles.find(tile => tile.pairId !== start.tiles[0].pairId);
    const checking = revealTile(once, other!.id);
    expect(checking.phase).toBe('CHECKING_MATCH');
    const third = start.tiles.find(tile => tile.id !== firstId && tile.id !== other!.id);
    expect(revealTile(checking, third!.id)).toBe(checking);
    expect(start.tiles[0].matched).toBe(false);
  });

  it('awards a pair, keeps the turn, and ignores a later skip penalty', () => {
    const start = baseGame();
    const matched = matchPair(start, 'pair-0');
    expect(matched.phase).toBe('CHALLENGE_SELECTION');
    expect(getCurrentPlayer(matched).matches).toBe(1);
    expect(matched.tiles.filter(tile => tile.pairId === 'pair-0').every(tile => tile.matched)).toBe(true);
    expect(revealTile(matched, matched.tiles.find(tile => !tile.matched)!.id)).toBe(matched);

    const skipped = finishChallenge(matched);
    expect(skipped.phase).toBe('PLAYING');
    expect(getCurrentPlayer(skipped).id).toBe('p1');
    expect(getCurrentPlayer(skipped).matches).toBe(1);
    expect(isGameComplete(skipped)).toBe(false);
  });

  it('advances the turn after a mismatch', () => {
    const start = baseGame();
    const next = mismatch(start);
    expect(next.phase).toBe('PLAYING');
    expect(getCurrentPlayer(next).id).toBe('p2');
    expect(next.firstTileId).toBeNull();
    expect(next.players.every(player => player.matches === 0)).toBe(true);
  });

  it('assigns only to another real player and can be skipped', () => {
    const matched = matchPair(baseGame(), 'pair-0');
    expect(assignChallenge(matched, 'missing')).toBe(matched);
    expect(assignChallenge(matched, 'p1')).toBe(matched);

    const assigned = assignChallenge(matched, 'p2');
    expect(assigned.phase).toBe('CHALLENGE_ASSIGNED');
    expect(assigned.assigneeId).toBe('p2');

    const active = acceptChallenge(assigned);
    expect(active.phase).toBe('CHALLENGE_ACTIVE');
    expect(active.currentChallenge?.text.length).toBeGreaterThan(0);

    const done = finishChallenge(active);
    expect(done.phase).toBe('PLAYING');
    expect(done.currentChallenge).toBeNull();
    expect(getGameProgress(done).matchesFound).toBe(1);
  });

  it('ends only after every pair is discovered and shares ties', () => {
    let state = baseGame(4);
    state = finishChallenge(matchPair(state, 'pair-0'));
    state = mismatch(state);
    state = mismatch(state);
    state = finishChallenge(matchPair(state, 'pair-1'));
    state = mismatch(state);
    state = finishChallenge(matchPair(state, 'pair-2'));
    expect(state.phase).toBe('PLAYING');
    expect(isGameComplete(state)).toBe(false);

    state = finishChallenge(matchPair(state, 'pair-3'));
    expect(state.phase).toBe('GAME_OVER');
    expect(isGameComplete(state)).toBe(true);
    expect(state.tiles.every(tile => tile.matched)).toBe(true);

    const winners = getWinners(state);
    expect(winners.map(winner => winner.matches)).toEqual([2, 2]);
    expect(getLeaderboard(state).map(entry => entry.rank)).toEqual([1, 1]);
  });

  it('reset clears the previous board and scores', () => {
    const played = finishChallenge(matchPair(baseGame(), 'pair-1'));
    const fresh = resetGame(played, stableRng);
    expect(fresh.phase).toBe('PLAYING');
    expect(fresh.players.every(player => player.matches === 0)).toBe(true);
    expect(fresh.tiles.every(tile => !tile.matched)).toBe(true);
    expect(fresh.usedChallengeIds).toEqual([]);
    expect(fresh.config.difficulties).toEqual(['FLIRTY']);
  });

  it('draws challenges only from the selected difficulties', () => {
    const spicyIds = new Set(CHALLENGES.filter(item => item.difficulty === 'SPICY').map(item => item.id));
    let state = createGame({
      players,
      pairCount: 4,
      difficulties: ['SPICY'],
      rng: stableRng
    });
    const seen = new Set<string>();
    for (let index = 0; index < 4; index += 1) {
      state = matchPair(state, `pair-${index}`);
      seen.add(state.currentChallenge!.id);
      expect(spicyIds.has(state.currentChallenge!.id)).toBe(true);
      state = finishChallenge(state);
    }
    expect(seen.size).toBeGreaterThan(0);
  });

  it('does not advance a round unless the challenge flow reached round complete', () => {
    const start = baseGame();
    expect(advanceRound(start)).toBe(start);
  });
});
