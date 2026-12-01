import {
  createMatch,
  killPlayer,
  maxWerewolves,
  nightOrder,
  resolveNight,
  tallyVotes,
  winner,
  wolfTargets
} from '../WerewolfEngine';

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

const names = ['Ava', 'Leo', 'Mia', 'Noah', 'Ivy', 'Sam'];

describe('WerewolfEngine', () => {
  it('deals the requested roles and keeps seating order', () => {
    const players = createMatch(names, { werewolfCount: 2, seer: true, doctor: true }, () => 0.42);
    expect(players.map(player => player.name)).toEqual(names);
    expect(players.filter(player => player.role === 'werewolf').length).toBe(2);
    expect(players.filter(player => player.role === 'seer').length).toBe(1);
    expect(players.filter(player => player.role === 'doctor').length).toBe(1);
    expect(players.filter(player => player.role === 'villager').length).toBe(2);
    expect(players.every(player => player.alive)).toBe(true);
  });

  it('deals the same table for the same random source', () => {
    const setup = { werewolfCount: 1, seer: true, doctor: false };
    const first = createMatch(names, setup, () => 0.2);
    const second = createMatch(names, setup, () => 0.2);
    expect(first).toEqual(second);
  });

  it('rejects a table that is too small or overloaded with wolves', () => {
    expect(() => createMatch(['A', 'B', 'C'], { werewolfCount: 1, seer: false, doctor: false })).toThrow();
    expect(maxWerewolves(6)).toBe(2);
    expect(() => createMatch(names, { werewolfCount: 3, seer: false, doctor: false })).toThrow();
    expect(() => createMatch(['Ava', 'ava', 'Mia', 'Noah'], { werewolfCount: 1, seer: false, doctor: false })).toThrow();
  });

  it('lets the doctor cancel the night kill', () => {
    expect(resolveNight('p2', 'p2')).toBeNull();
    expect(resolveNight('p2', 'p1')).toBe('p2');
    expect(resolveNight('p2', null)).toBe('p2');
  });

  it('skips a dead seer and only offers village targets to the pack', () => {
    const players = createMatch(names, { werewolfCount: 1, seer: true, doctor: true }, () => 0.15);
    const seer = players.find(player => player.role === 'seer');
    if (!seer) throw new Error('missing seer');
    const after = killPlayer(players, seer.id);
    expect(nightOrder(after)).toEqual(['wolves', 'doctor']);
    expect(wolfTargets(after).some(player => player.role === 'werewolf')).toBe(false);
    expect(wolfTargets(after).every(player => player.alive)).toBe(true);
  });

  it('eliminates a plurality and ignores a tie', () => {
    const majority = tallyVotes([
      { voterId: 'p0', targetId: 'p1' },
      { voterId: 'p2', targetId: 'p1' },
      { voterId: 'p3', targetId: 'p2' }
    ]);
    expect(majority.eliminatedId).toBe('p1');
    expect(majority.counts.p1).toBe(2);

    const tie = tallyVotes([
      { voterId: 'p0', targetId: 'p1' },
      { voterId: 'p2', targetId: 'p3' }
    ]);
    expect(tie.eliminatedId).toBeNull();
  });

  it('gives the village the win when the pack is gone', () => {
    const players = createMatch(names, { werewolfCount: 1, seer: false, doctor: false }, () => 0.3);
    const wolf = players.find(player => player.role === 'werewolf');
    if (!wolf) throw new Error('missing wolf');
    expect(winner(killPlayer(players, wolf.id))).toBe('village');
  });

  it('gives the werewolves the win once they match the village', () => {
    let players = createMatch(names.slice(0, 4), { werewolfCount: 1, seer: false, doctor: false }, () => 0.3);
    const village = players.filter(player => player.role !== 'werewolf');
    players = killPlayer(players, village[0].id);
    players = killPlayer(players, village[1].id);
    expect(winner(players)).toBe('werewolves');
    expect(winner(players.map(player => ({ ...player, alive: player.role === 'werewolf' })))).toBe('werewolves');
  });
});
