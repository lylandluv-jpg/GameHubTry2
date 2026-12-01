import {
  advance,
  confirmPass,
  createGame,
  lockPick,
  peek,
  publicView,
  startPicking
} from '../SecretPickEngine';
import { SecretPickConfig, SecretPickGameState } from '../SecretPickTypes';

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
interface JestMatchers {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toThrow(expected?: unknown): void;
  toHaveLength(expected: number): void;
}
declare function expect(value: unknown): JestMatchers;

const players = [
  { id: 'p1', name: 'Ava' },
  { id: 'p2', name: 'Leo' },
  { id: 'p3', name: 'Mina' }
];

function config(): SecretPickConfig {
  return {
    players,
    totalRounds: 1,
    prompts: [{ id: 'hour', text: 'Who would you disappear with for an hour?' }],
    rng: () => 0
  };
}

function choose(state: SecretPickGameState, targets: string[]): SecretPickGameState {
  let current = confirmPass(startPicking(state));
  targets.forEach((target, index) => {
    current = lockPick(current, target);
    if (index < targets.length - 1) {
      current = confirmPass(current);
    }
  });
  return current;
}

describe('SecretPickEngine', () => {
  it('spotlights only a mutual pick', () => {
    const view = publicView(choose(createGame(config()), ['p2', 'p1', 'p1']));
    expect(view.phase).toBe('SPOTLIGHT');
    expect(view.mutuals).toEqual([{ aName: 'Ava', bName: 'Leo' }]);
    expect(view.hiddenCount).toBe(1);
    expect(view.seats.find(seat => seat.name === 'Ava')?.points).toBe(1);
    expect(view.seats.find(seat => seat.name === 'Mina')?.points).toBe(0);
  });

  it('keeps a one-way cycle hidden', () => {
    const view = publicView(choose(createGame(config()), ['p2', 'p3', 'p1']));
    expect(view.mutuals).toHaveLength(0);
    expect(view.hiddenCount).toBe(3);
  });

  it('charges a sip to reveal the next hidden pick', () => {
    let state = choose(createGame(config()), ['p2', 'p1', 'p1']);
    state = peek(state, 'p2');
    const view = publicView(state);
    expect(view.hiddenCount).toBe(0);
    expect(view.reveals[0].fromName).toBe('Mina');
    expect(view.reveals[0].toName).toBe('Ava');
    expect(view.seats.find(seat => seat.name === 'Leo')?.drinks).toBe(1);
    expect(() => peek(state, 'p1')).toThrow();
  });

  it('rejects picking yourself', () => {
    const picking = confirmPass(startPicking(createGame(config())));
    expect(() => lockPick(picking, 'p1')).toThrow();
    expect(publicView(advance(choose(createGame(config()), ['p2', 'p3', 'p1']))).phase).toBe('GAME_OVER');
  });
});
