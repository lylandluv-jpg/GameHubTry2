import { RapidFireTimerConfig } from './RapidFireTypes';

function monotonicNow(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

export class RapidFireTimerEngine {
  private readonly durationMs: number;
  private readonly onTick?: (remaining: number) => void;
  private readonly onComplete: () => void;
  private readonly now: () => number;
  private readonly setTimer: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  private readonly clearTimer: (id: ReturnType<typeof setTimeout>) => void;
  private readonly tickInterval: number;

  private elapsedBeforePause = 0;
  private runningSince: number | null = null;
  private running = false;
  private started = false;
  private finished = false;
  private halted = false;
  private completedOnce = false;
  private completionHandle: ReturnType<typeof setTimeout> | null = null;
  private tickHandle: ReturnType<typeof setTimeout> | null = null;

  constructor(config: RapidFireTimerConfig) {
    if (!Number.isFinite(config.duration) || config.duration <= 0) {
      throw new Error('Timer duration must be greater than zero');
    }
    this.durationMs = config.duration * 1000;
    this.onTick = config.onTick;
    this.onComplete = config.onComplete;
    this.now = config.now ?? monotonicNow;
    this.setTimer = config.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = config.clearTimer ?? ((id) => clearTimeout(id));
    this.tickInterval = config.tickInterval ?? 50;
  }

  start(): void {
    if (this.running || this.finished || this.halted) {
      return;
    }
    this.started = true;
    this.running = true;
    this.runningSince = this.now();
    this.arm();
  }

  pause(): void {
    if (!this.running || this.runningSince === null) {
      return;
    }
    this.elapsedBeforePause += this.now() - this.runningSince;
    this.runningSince = null;
    this.running = false;
    this.clearHandles();
  }

  resume(): void {
    if (this.running || this.finished || this.halted || !this.started) {
      return;
    }
    this.running = true;
    this.runningSince = this.now();
    this.arm();
  }

  reset(): void {
    this.clearHandles();
    this.elapsedBeforePause = 0;
    this.runningSince = null;
    this.running = false;
    this.started = false;
    this.finished = false;
    this.halted = false;
    this.completedOnce = false;
  }

  stop(): void {
    this.clearHandles();
    this.running = false;
    this.runningSince = null;
    this.halted = true;
  }

  getRemainingTime(): number {
    return this.remainingMs() / 1000;
  }

  private remainingMs(): number {
    const runningElapsed = this.runningSince === null ? 0 : this.now() - this.runningSince;
    const elapsed = Math.max(0, this.elapsedBeforePause + runningElapsed);
    return Math.max(0, this.durationMs - elapsed);
  }

  private arm(): void {
    this.clearHandles();
    const remaining = this.remainingMs();
    this.onTick?.(remaining / 1000);
    if (remaining <= 0) {
      this.finish();
      return;
    }
    this.completionHandle = this.setTimer(() => this.finish(), remaining);
    this.tickHandle = this.setTimer(() => this.tick(), this.tickInterval);
  }

  private tick(): void {
    if (!this.running || this.halted || this.finished) {
      return;
    }
    const remaining = this.remainingMs();
    this.onTick?.(remaining / 1000);
    if (remaining <= 0) {
      this.finish();
      return;
    }
    this.tickHandle = this.setTimer(() => this.tick(), this.tickInterval);
  }

  private finish(): void {
    if (this.completedOnce || this.halted) {
      return;
    }
    this.completedOnce = true;
    this.finished = true;
    this.running = false;
    this.runningSince = null;
    this.elapsedBeforePause = this.durationMs;
    this.clearHandles();
    this.onTick?.(0);
    this.onComplete();
  }

  private clearHandles(): void {
    if (this.completionHandle !== null) {
      this.clearTimer(this.completionHandle);
      this.completionHandle = null;
    }
    if (this.tickHandle !== null) {
      this.clearTimer(this.tickHandle);
      this.tickHandle = null;
    }
  }
}
