import { CouplesMatchEngine } from './engine/CouplesMatchEngine';
import { CouplesGameConfig } from './engine/CouplesMatchTypes';

let held: { key: string; engine: CouplesMatchEngine } | null = null;

export function openCouplesSession(key: string, config: CouplesGameConfig): CouplesMatchEngine {
  if (held && held.key === key) {
    return held.engine;
  }
  const engine = CouplesMatchEngine.createGame(config);
  held = { key, engine };
  return engine;
}

export function clearCouplesSession(): void {
  held = null;
}
