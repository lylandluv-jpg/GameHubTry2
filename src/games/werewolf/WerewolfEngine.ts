export type WerewolfRole = 'villager' | 'werewolf' | 'seer' | 'doctor';
export type WerewolfSide = 'village' | 'werewolves';
export type NightStep = 'wolves' | 'seer' | 'doctor';

export interface WerewolfPlayer {
  id: string;
  name: string;
  role: WerewolfRole;
  alive: boolean;
}

export interface WerewolfSetup {
  werewolfCount: number;
  seer: boolean;
  doctor: boolean;
}

export interface WerewolfVote {
  voterId: string;
  targetId: string;
}

export interface VoteTally {
  eliminatedId: string | null;
  counts: Record<string, number>;
}

const MIN_PLAYERS = 4;

export function maxWerewolves(playerCount: number): number {
  if (playerCount < MIN_PLAYERS) return 0;
  return Math.floor((playerCount - 1) / 2);
}

export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const swap = copy[i];
    copy[i] = copy[j];
    copy[j] = swap;
  }
  return copy;
}

export function createMatch(
  names: string[],
  setup: WerewolfSetup,
  rng: () => number = Math.random
): WerewolfPlayer[] {
  const trimmed = names.map(name => name.trim());
  if (trimmed.length < MIN_PLAYERS) {
    throw new Error(`Need at least ${MIN_PLAYERS} players`);
  }
  if (trimmed.some(name => name.length === 0)) {
    throw new Error('Every player needs a name');
  }
  const unique = new Set(trimmed.map(name => name.toLowerCase()));
  if (unique.size !== trimmed.length) {
    throw new Error('Player names must be unique');
  }

  const wolfCap = maxWerewolves(trimmed.length);
  if (setup.werewolfCount < 1 || setup.werewolfCount > wolfCap) {
    throw new Error(`Use 1 to ${wolfCap} werewolves`);
  }

  const roles: WerewolfRole[] = Array.from({ length: setup.werewolfCount }, () => 'werewolf');
  if (setup.seer) roles.push('seer');
  if (setup.doctor) roles.push('doctor');
  if (roles.length > trimmed.length) {
    throw new Error('Not enough players for those roles');
  }
  while (roles.length < trimmed.length) roles.push('villager');

  const dealt = shuffle(roles, rng);
  return trimmed.map((name, index) => ({
    id: `p${index}`,
    name,
    role: dealt[index],
    alive: true
  }));
}

export function livingPlayers(players: WerewolfPlayer[]): WerewolfPlayer[] {
  return players.filter(player => player.alive);
}

export function nightOrder(players: WerewolfPlayer[]): NightStep[] {
  const steps: NightStep[] = [];
  if (players.some(player => player.alive && player.role === 'werewolf')) steps.push('wolves');
  if (players.some(player => player.alive && player.role === 'seer')) steps.push('seer');
  if (players.some(player => player.alive && player.role === 'doctor')) steps.push('doctor');
  return steps;
}

export function wolfTargets(players: WerewolfPlayer[]): WerewolfPlayer[] {
  return players.filter(player => player.alive && player.role !== 'werewolf');
}

export function resolveNight(victimId: string, protectId: string | null): string | null {
  if (!victimId) return null;
  if (protectId && protectId === victimId) return null;
  return victimId;
}

export function killPlayer(players: WerewolfPlayer[], playerId: string): WerewolfPlayer[] {
  return players.map(player => (
    player.id === playerId ? { ...player, alive: false } : player
  ));
}

export function tallyVotes(votes: WerewolfVote[]): VoteTally {
  const counts: Record<string, number> = {};
  votes.forEach(vote => {
    counts[vote.targetId] = (counts[vote.targetId] ?? 0) + 1;
  });

  let top = 0;
  let leaders: string[] = [];
  Object.entries(counts).forEach(([id, count]) => {
    if (count > top) {
      top = count;
      leaders = [id];
    } else if (count === top) {
      leaders.push(id);
    }
  });

  return {
    eliminatedId: leaders.length === 1 ? leaders[0] : null,
    counts
  };
}

export function winner(players: WerewolfPlayer[]): WerewolfSide | null {
  const wolves = players.filter(player => player.alive && player.role === 'werewolf').length;
  const village = players.filter(player => player.alive && player.role !== 'werewolf').length;
  if (wolves === 0) return 'village';
  if (village === 0 || wolves >= village) return 'werewolves';
  return null;
}

export function roleLabel(role: WerewolfRole): string {
  if (role === 'werewolf') return 'Werewolf';
  if (role === 'seer') return 'Seer';
  if (role === 'doctor') return 'Doctor';
  return 'Villager';
}

export function roleBlurb(role: WerewolfRole): string {
  if (role === 'werewolf') {
    return 'Each night your pack chooses one person to eliminate. By day, blend in and survive the vote.';
  }
  if (role === 'seer') {
    return 'Each night you learn whether one living player is a werewolf. Keep it secret.';
  }
  if (role === 'doctor') {
    return 'Each night you protect one living player, including yourself. A protected target survives the night.';
  }
  return 'You have no night power. Find the werewolves in the day vote.';
}
