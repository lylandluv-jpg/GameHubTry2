import { RAPID_FIRE_PROMPTS } from '../prompts';
import {
  awardPoints,
  claimAnswers,
  createGame,
  getCurrentPlayer,
  getLeaderboard,
  getWinners,
  isGameComplete,
  markTimerComplete,
  nextPlayer,
  resetGame,
  resolveElimination,
  skipPrompt,
  startTurn,
  submitResult
} from '../RapidFireEngine';
import { RapidFireTimerEngine } from '../RapidFireTimerEngine';
import { RapidFireConfig, RapidFireGameState } from '../RapidFireTypes';
import { displaySeconds, timerBand } from '../RapidFireUtils';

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
  { id: 'p2', name: 'Leo' }
];

function baseConfig(overrides: Partial<RapidFireConfig> = {}): RapidFireConfig {
  return {
    players,
    totalRounds: 10,
    difficulties: ['FUN'],
    timerDuration: 5,
    noRepeats: true,
    doublePoints: false,
    suddenDeath: false,
    skipEnabled: true,
    rng: () => 0.5,
    ...overrides
  };
}

function succeed(state: RapidFireGameState): RapidFireGameState {
  return submitResult(markTimerComplete(startTurn(state)), 'SUCCESS');
}

describe('RapidFire prompts', () => {
  it('ships a large unique deck across every difficulty', () => {
    expect(RAPID_FIRE_PROMPTS.length).toBeGreaterThan(99);
    (['FUN', 'SPICY', 'EXTREME'] as const).forEach(difficulty => {
      const count = RAPID_FIRE_PROMPTS.filter(prompt => prompt.difficulty === difficulty).length;
      expect(count).toBeGreaterThan(29);
    });
    const ids = RAPID_FIRE_PROMPTS.map(prompt => prompt.id);
    const texts = RAPID_FIRE_PROMPTS.map(prompt => prompt.text);
    expect(new Set(ids).size).toBe(RAPID_FIRE_PROMPTS.length);
    expect(new Set(texts).size).toBe(RAPID_FIRE_PROMPTS.length);
    expect(RAPID_FIRE_PROMPTS[0].id).toBe('rf001');
    expect(RAPID_FIRE_PROMPTS[0].text).toBe('Name 3 things you should never say on a first date.');
    RAPID_FIRE_PROMPTS.forEach(prompt => {
      expect(prompt.answersRequired).toBe(3);
      expect(prompt.points).toBe(1);
    });
  });
});

describe('RapidFireEngine', () => {
  it('rejects fewer than two players, bad rounds, and bad timers', () => {
    expect(() => createGame(baseConfig({ players: [players[0]] }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 0 }))).toThrow();
    expect(() => createGame(baseConfig({ totalRounds: 51 }))).toThrow();
    expect(() => createGame(baseConfig({ timerDuration: 4 as unknown as 5 }))).toThrow();
    expect(() => createGame(baseConfig({ difficulties: [] }))).toThrow();
  });

  it('does not award points when the timer ends', () => {
    const started = startTurn(createGame(baseConfig()));
    const judged = markTimerComplete(started);
    expect(judged.gamePhase).toBe('RESULT');
    expect(getCurrentPlayer(judged).score).toBe(0);
    expect(judged.result).toBe(null);
  });

  it('awards a point once for a valid answer and rejects a second vote', () => {
    const done = succeed(createGame(baseConfig()));
    expect(getCurrentPlayer(done).score).toBe(1);
    expect(done.result).toBe('SUCCESS');
    expect(getCurrentPlayer(done).successfulRounds).toBe(1);
    expect(() => submitResult(done, 'SUCCESS')).toThrow();
    expect(() => awardPoints(done, 'p1', 1)).toThrow();
  });

  it('awards nothing for an invalid answer', () => {
    const done = submitResult(markTimerComplete(startTurn(createGame(baseConfig()))), 'FAILED');
    expect(getCurrentPlayer(done).score).toBe(0);
    expect(getCurrentPlayer(done).failedRounds).toBe(1);
    expect(done.pointsAwarded).toBe(0);
  });

  it('awards double points only when that challenge is marked', () => {
    const doubled = succeed(createGame(baseConfig({ doublePoints: true, rng: () => 0 })));
    expect(doubled.doublePointsActive).toBe(true);
    expect(getCurrentPlayer(doubled).score).toBe(2);

    const single = succeed(createGame(baseConfig({ doublePoints: true, rng: () => 0.99 })));
    expect(single.doublePointsActive).toBe(false);
    expect(getCurrentPlayer(single).score).toBe(1);
  });

  it('rotates players and ends on the final round, including joint winners', () => {
    let state = createGame(baseConfig({ totalRounds: 1, difficulties: ['FUN', 'SPICY'] }));
    state = nextPlayer(succeed(state));
    expect(state.gamePhase).toBe('HANDOFF');
    expect(getCurrentPlayer(state).name).toBe('Leo');
    expect(state.currentRound).toBe(1);
    state = nextPlayer(succeed(state));
    expect(isGameComplete(state)).toBe(true);
    expect(state.endReason).toBe('ROUNDS');
    expect(getWinners(state).length).toBe(2);
    expect(getLeaderboard(state)[0].rank).toBe(1);
    expect(getLeaderboard(state)[1].rank).toBe(1);
  });

  it('does not repeat prompts until the selected deck is exhausted', () => {
    const funCount = RAPID_FIRE_PROMPTS.filter(prompt => prompt.difficulty === 'FUN').length;
    let state = createGame(baseConfig({ totalRounds: 50 }));
    const ids: string[] = [];
    for (let turn = 0; turn < funCount; turn += 1) {
      state = submitResult(markTimerComplete(startTurn(state)), 'FAILED');
      ids.push(state.selectedPrompt?.id ?? '');
      state = nextPlayer(state);
    }
    expect(new Set(ids).size).toBe(funCount);
    expect(state.recycledDeck).toBe(false);
    state = startTurn(state);
    expect(ids.includes(state.selectedPrompt?.id ?? '')).toBe(true);
    expect(state.recycledDeck).toBe(true);
  });

  it('allows one skip per player and does not score it', () => {
    let state = skipPrompt(startTurn(createGame(baseConfig())));
    expect(getCurrentPlayer(state).score).toBe(0);
    expect(getCurrentPlayer(state).skipsRemaining).toBe(0);
    expect(getCurrentPlayer(state).failedRounds).toBe(0);
    expect(state.result).toBe('SKIPPED');
    state = nextPlayer(state);
    state = nextPlayer(succeed(state));
    expect(() => skipPrompt(startTurn(state))).toThrow();
  });

  it('pauses the turn and blocks a result until resume', () => {
    const paused = { ...markTimerComplete(startTurn(createGame(baseConfig()))), paused: true };
    expect(() => submitResult(paused, 'SUCCESS')).toThrow();
    const running = startTurn(createGame(baseConfig()));
    const held = { ...running, paused: true };
    expect(() => markTimerComplete(held)).toThrow();
    expect(() => claimAnswers(held)).toThrow();
  });

  it('asks for an elimination vote after three straight misses', () => {
    let state = createGame(baseConfig({ suddenDeath: true, totalRounds: 6 }));
    const missAva = () => {
      state = submitResult(markTimerComplete(startTurn(state)), 'FAILED');
    };
    const passLeo = () => {
      state = nextPlayer(state);
      state = nextPlayer(succeed(state));
    };
    missAva();
    passLeo();
    missAva();
    passLeo();
    missAva();
    expect(state.pendingElimination).toBe(true);
    expect(() => nextPlayer(state)).toThrow();
    const ended = resolveElimination(state, true);
    expect(isGameComplete(ended)).toBe(true);
    expect(ended.endReason).toBe('LAST_STANDING');
    expect(getWinners(ended).map(winner => winner.name)).toEqual(['Leo']);
  });

  it('resets scores and the deck for a new game', () => {
    const finished = nextPlayer(succeed(createGame(baseConfig({ totalRounds: 1 }))));
    const again = resetGame(finished.gamePhase === 'GAME_OVER' ? finished : nextPlayer(succeed(finished)));
    expect(again.players.every(player => player.score === 0)).toBe(true);
    expect(again.currentRound).toBe(1);
    expect(again.gamePhase).toBe('HANDOFF');
    expect(again.usedPromptIds.length).toBe(0);
  });

  it('rejects a second ready on the same handoff', () => {
    const live = startTurn(createGame(baseConfig()));
    expect(() => startTurn(live)).toThrow();
  });
});

describe('RapidFireTimerEngine', () => {
  function clock() {
    let time = 0;
    let nextId = 1;
    const queue: { id: number; at: number; fn: () => void; cleared: boolean }[] = [];
    const setTimer = (fn: () => void, ms: number) => {
      const id = nextId;
      nextId += 1;
      queue.push({ id, at: time + ms, fn, cleared: false });
      return id as unknown as ReturnType<typeof setTimeout>;
    };
    const clearTimer = (handle: ReturnType<typeof setTimeout>) => {
      const id = handle as unknown as number;
      const item = queue.find(entry => entry.id === id);
      if (item) {
        item.cleared = true;
      }
    };
    const step = (ms: number) => {
      const target = time + ms;
      let guard = 0;
      while (guard < 10000) {
        guard += 1;
        let nextIndex = -1;
        queue.forEach((entry, index) => {
          if (entry.cleared || entry.at > target) {
            return;
          }
          if (nextIndex === -1 || entry.at < queue[nextIndex].at) {
            nextIndex = index;
          }
        });
        if (nextIndex === -1) {
          break;
        }
        const next = queue[nextIndex];
        time = next.at;
        next.cleared = true;
        next.fn();
      }
      time = target;
    };
    return { setTimer, clearTimer, step, now: () => time };
  }

  it('completes once from elapsed time and ignores extra starts', () => {
    const timerClock = clock();
    let completions = 0;
    let latest = 5;
    const engine = new RapidFireTimerEngine({
      duration: 5,
      tickInterval: 1000,
      now: timerClock.now,
      setTimer: timerClock.setTimer,
      clearTimer: timerClock.clearTimer,
      onTick: remaining => {
        latest = remaining;
      },
      onComplete: () => {
        completions += 1;
      }
    });
    engine.start();
    engine.start();
    timerClock.step(1000);
    expect(engine.getRemainingTime()).toBe(4);
    timerClock.step(4000);
    expect(completions).toBe(1);
    expect(latest).toBe(0);
    timerClock.step(5000);
    expect(completions).toBe(1);
    engine.start();
    expect(completions).toBe(1);
  });

  it('pauses, resumes, and can be stopped before completion', () => {
    const timerClock = clock();
    let completions = 0;
    const engine = new RapidFireTimerEngine({
      duration: 5,
      tickInterval: 500,
      now: timerClock.now,
      setTimer: timerClock.setTimer,
      clearTimer: timerClock.clearTimer,
      onComplete: () => {
        completions += 1;
      }
    });
    engine.start();
    timerClock.step(2000);
    engine.pause();
    timerClock.step(5000);
    expect(completions).toBe(0);
    expect(engine.getRemainingTime()).toBe(3);
    engine.resume();
    timerClock.step(3000);
    expect(completions).toBe(1);

    const stopped = clock();
    let stoppedCompletions = 0;
    const halted = new RapidFireTimerEngine({
      duration: 5,
      tickInterval: 1000,
      now: stopped.now,
      setTimer: stopped.setTimer,
      clearTimer: stopped.clearTimer,
      onComplete: () => {
        stoppedCompletions += 1;
      }
    });
    halted.start();
    halted.stop();
    stopped.step(6000);
    expect(stoppedCompletions).toBe(0);
    halted.reset();
    halted.start();
    stopped.step(5000);
    expect(stoppedCompletions).toBe(1);
  });
});

describe('RapidFire timer display', () => {
  it('counts 5, 4, 3, 2, 1, then 0 without skipping', () => {
    expect(displaySeconds(5)).toBe(5);
    expect(displaySeconds(4.01)).toBe(5);
    expect(displaySeconds(4)).toBe(4);
    expect(displaySeconds(1)).toBe(1);
    expect(displaySeconds(0.2)).toBe(1);
    expect(displaySeconds(0)).toBe(0);
    expect(timerBand(5)).toBe('green');
    expect(timerBand(3)).toBe('yellow');
    expect(timerBand(1)).toBe('red');
  });
});
