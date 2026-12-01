import React, { useMemo, useState } from 'react';
import {
  Alert,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme, gameColors } from '../src/systems/ThemeSystem';
import {
  WerewolfPlayer,
  WerewolfRole,
  WerewolfSide,
  WerewolfVote,
  createMatch,
  killPlayer,
  livingPlayers,
  nightOrder,
  resolveNight,
  roleBlurb,
  roleLabel,
  tallyVotes,
  winner,
  wolfTargets
} from '../src/games/werewolf/WerewolfEngine';

const accentColor = gameColors.werewolf;

type Phase =
  | { name: 'role-pass'; index: number }
  | { name: 'role-card'; index: number }
  | { name: 'eyes-closed' }
  | { name: 'wolf-pass' }
  | { name: 'wolf-pick' }
  | { name: 'seer-pass' }
  | { name: 'seer-pick' }
  | { name: 'seer-result'; targetId: string }
  | { name: 'doctor-pass' }
  | { name: 'doctor-pick' }
  | { name: 'dawn'; line: string }
  | { name: 'discuss' }
  | { name: 'vote-pass'; index: number }
  | { name: 'vote-pick'; index: number }
  | { name: 'tally'; eliminatedId: string | null; counts: Record<string, number> }
  | { name: 'end'; side: WerewolfSide; line: string };

const ROLE_COLOR: Record<WerewolfRole, string> = {
  werewolf: '#F43F5E',
  seer: '#38BDF8',
  doctor: '#34D399',
  villager: '#E5E7EB'
};

function roleIcon(role: WerewolfRole): keyof typeof Ionicons.glyphMap {
  if (role === 'werewolf') return 'moon';
  if (role === 'seer') return 'eye';
  if (role === 'doctor') return 'medkit';
  return 'people';
}

export default function WerewolfGameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    players?: string;
    werewolfCount?: string;
    seer?: string;
    doctor?: string;
  }>();

  const setup = useMemo(() => {
    const names: string[] = params.players ? JSON.parse(params.players) : [];
    return {
      names,
      werewolfCount: parseInt(params.werewolfCount || '1', 10),
      seer: params.seer !== 'false',
      doctor: params.doctor !== 'false'
    };
  }, [params.players, params.werewolfCount, params.seer, params.doctor]);

  const [players, setPlayers] = useState<WerewolfPlayer[]>(() => {
    try {
      return createMatch(setup.names, {
        werewolfCount: setup.werewolfCount,
        seer: setup.seer,
        doctor: setup.doctor
      });
    } catch {
      return [];
    }
  });
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<Phase>({ name: 'role-pass', index: 0 });
  const [victimId, setVictimId] = useState<string | null>(null);
  const [votes, setVotes] = useState<WerewolfVote[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const living = livingPlayers(players);
  const wolves = players.filter(player => player.role === 'werewolf');
  const seer = players.find(player => player.role === 'seer') ?? null;
  const doctor = players.find(player => player.role === 'doctor') ?? null;

  const findPlayer = (id: string | null) => players.find(player => player.id === id) ?? null;

  const resetSelection = () => setSelectedId(null);

  const afterWolves = () => {
    const order = nightOrder(players);
    if (order.includes('seer')) setPhase({ name: 'seer-pass' });
    else if (order.includes('doctor')) setPhase({ name: 'doctor-pass' });
    else closeNight(victimId, null);
  };

  const closeNight = (nextVictimId: string | null, nextProtectId: string | null) => {
    const killedId = nextVictimId ? resolveNight(nextVictimId, nextProtectId) : null;
    const next = killedId ? killPlayer(players, killedId) : players;
    const person = findPlayer(killedId);
    const line = person
      ? `${person.name} was found at dawn. They were a ${roleLabel(person.role)}.`
      : 'Dawn breaks. Nobody died last night.';
    setPlayers(next);
    const side = winner(next);
    setPhase(side ? { name: 'end', side, line } : { name: 'dawn', line });
  };

  const confirmWolf = () => {
    if (!selectedId) return;
    setVictimId(selectedId);
    resetSelection();
    const order = nightOrder(players);
    if (order.includes('seer')) setPhase({ name: 'seer-pass' });
    else if (order.includes('doctor')) setPhase({ name: 'doctor-pass' });
    else closeNight(selectedId, null);
  };

  const confirmSeer = () => {
    if (!selectedId) return;
    const targetId = selectedId;
    resetSelection();
    setPhase({ name: 'seer-result', targetId });
  };

  const afterSeer = () => {
    if (nightOrder(players).includes('doctor')) setPhase({ name: 'doctor-pass' });
    else closeNight(victimId, null);
  };

  const confirmDoctor = () => {
    if (!selectedId) return;
    const chosen = selectedId;
    resetSelection();
    closeNight(victimId, chosen);
  };

  const startVote = () => {
    setVotes([]);
    resetSelection();
    setPhase({ name: 'vote-pass', index: 0 });
  };

  const confirmVote = () => {
    const voter = living[phase.name === 'vote-pick' ? phase.index : 0];
    if (!voter || !selectedId || phase.name !== 'vote-pick') return;
    const nextVotes = [...votes, { voterId: voter.id, targetId: selectedId }];
    setVotes(nextVotes);
    resetSelection();
    if (phase.index + 1 < living.length) {
      setPhase({ name: 'vote-pass', index: phase.index + 1 });
      return;
    }
    const result = tallyVotes(nextVotes);
    setPhase({ name: 'tally', eliminatedId: result.eliminatedId, counts: result.counts });
  };

  const finishDay = () => {
    if (phase.name !== 'tally') return;
    const eliminated = findPlayer(phase.eliminatedId);
    const next = eliminated ? killPlayer(players, eliminated.id) : players;
    setPlayers(next);
    const side = winner(next);
    if (side) {
      const line = eliminated
        ? `${eliminated.name} is voted out. They were a ${roleLabel(eliminated.role)}.`
        : 'The vote was tied. Nobody leaves the village.';
      setPhase({ name: 'end', side, line });
      return;
    }
    setVictimId(null);
    setVotes([]);
    setRound(current => current + 1);
    setPhase({ name: 'eyes-closed' });
  };

  const advanceRole = () => {
    if (phase.name === 'role-card' && phase.index + 1 < players.length) {
      setPhase({ name: 'role-pass', index: phase.index + 1 });
      return;
    }
    setPhase({ name: 'eyes-closed' });
  };

  const isNight = phase.name === 'eyes-closed'
    || phase.name.startsWith('wolf')
    || phase.name.startsWith('seer')
    || phase.name.startsWith('doctor');
  const headerLabel = phase.name.startsWith('role')
    ? 'Roles'
    : isNight
      ? `Night ${round}`
      : `Day ${round}`;

  if (players.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <PassCard
            kicker="Werewolf"
            title="This table can't start"
            body="Werewolf needs at least 4 uniquely named players."
            action="Back to games"
            onPress={() => router.push('/dashboard' as any)}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            Alert.alert('Leave Werewolf?', 'This game will end for everyone.', [
              { text: 'Stay', style: 'cancel' },
              { text: 'Leave', style: 'destructive', onPress: () => router.push('/dashboard' as any) }
            ]);
          }}
          hitSlop={12}
          style={styles.headerButton}
        >
          <Ionicons name="close" size={24} color={theme.colors.text} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Ionicons name={isNight ? 'moon' : 'sunny'} size={16} color={accentColor} />
          <Text style={styles.headerTitle}>{headerLabel}</Text>
        </View>
        <View style={styles.headerButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {phase.name === 'role-pass' && (
          <PassCard
            kicker="Private role"
            title={`Pass the phone to ${players[phase.index]?.name}`}
            body="Everyone else look away. The next screen shows this player's role."
            action={`I'm ${players[phase.index]?.name}`}
            onPress={() => setPhase({ name: 'role-card', index: phase.index })}
          />
        )}

        {phase.name === 'role-card' && (
          <RoleCard
            player={players[phase.index]}
            pack={wolves.filter(wolf => wolf.id !== players[phase.index]?.id).map(wolf => wolf.name)}
            onHide={advanceRole}
          />
        )}

        {phase.name === 'eyes-closed' && (
          <PassCard
            kicker="Night falls"
            title="Everyone close your eyes"
            body="Keep the phone face down until the werewolves are ready. Only the called role should look."
            action="Werewolves, wake up"
            onPress={() => {
              resetSelection();
              setPhase({ name: 'wolf-pass' });
            }}
          />
        )}

        {phase.name === 'wolf-pass' && (
          <PassCard
            kicker="Werewolves"
            title="Pass the phone to the pack"
            body={`${wolves.filter(wolf => wolf.alive).map(wolf => wolf.name).join(' and ')} decide together. One of you enters the choice.`}
            action="The pack is looking"
            onPress={() => {
              resetSelection();
              setPhase({ name: 'wolf-pick' });
            }}
          />
        )}

        {phase.name === 'wolf-pick' && (
          <PickCard
            kicker="Werewolves"
            title="Choose someone to eliminate"
            body={`Your pack: ${wolves.map(wolf => wolf.name).join(', ')}.`}
            options={wolfTargets(players)}
            selectedId={selectedId}
            onSelect={setSelectedId}
            action="Confirm night kill"
            onConfirm={confirmWolf}
          />
        )}

        {phase.name === 'seer-pass' && seer && (
          <PassCard
            kicker="Seer"
            title={seer.alive ? `Pass the phone to ${seer.name}` : 'The Seer is gone'}
            body={seer.alive
              ? 'Werewolves, close your eyes. Only the Seer should see the next screen.'
              : 'Skip ahead.'}
            action={seer.alive ? `I'm ${seer.name}` : 'Continue'}
            onPress={() => {
              resetSelection();
              if (seer.alive) setPhase({ name: 'seer-pick' });
              else afterWolves();
            }}
          />
        )}

        {phase.name === 'seer-pick' && (
          <PickCard
            kicker="Seer"
            title="Who do you investigate?"
            body="You learn if they are a werewolf. Hide the answer before you hand the phone back."
            options={living.filter(player => player.id !== seer?.id)}
            selectedId={selectedId}
            onSelect={setSelectedId}
            action="Reveal"
            onConfirm={confirmSeer}
          />
        )}

        {phase.name === 'seer-result' && (
          <ResultCard
            kicker="Seer"
            title={findPlayer(phase.targetId)?.name ?? 'Unknown'}
            body={findPlayer(phase.targetId)?.role === 'werewolf'
              ? 'This player is a werewolf.'
              : 'This player is not a werewolf.'}
            tone={findPlayer(phase.targetId)?.role === 'werewolf' ? '#F43F5E' : '#34D399'}
            action="Hide and continue"
            onPress={afterSeer}
          />
        )}

        {phase.name === 'doctor-pass' && doctor && (
          <PassCard
            kicker="Doctor"
            title={doctor.alive ? `Pass the phone to ${doctor.name}` : 'The Doctor is gone'}
            body={doctor.alive
              ? 'Everyone else keep your eyes closed. The Doctor chooses one person to protect.'
              : 'Skip ahead.'}
            action={doctor.alive ? `I'm ${doctor.name}` : 'Continue'}
            onPress={() => {
              resetSelection();
              if (doctor.alive) setPhase({ name: 'doctor-pick' });
              else closeNight(victimId, null);
            }}
          />
        )}

        {phase.name === 'doctor-pick' && (
          <PickCard
            kicker="Doctor"
            title="Who do you protect?"
            body="You may protect yourself. If the pack chose this person, they survive."
            options={living}
            selectedId={selectedId}
            onSelect={setSelectedId}
            action="Protect"
            onConfirm={confirmDoctor}
          />
        )}

        {phase.name === 'dawn' && (
          <PassCard
            kicker="Dawn"
            title="Open your eyes"
            body={phase.line}
            action="Talk, then vote"
            onPress={() => setPhase({ name: 'discuss' })}
          />
        )}

        {phase.name === 'discuss' && (
          <PassCard
            kicker="Day"
            title="Find the werewolves"
            body={`${living.map(player => player.name).join(', ')} are still in the game. Accuse, defend, then vote in secret.`}
            action="Start the vote"
            onPress={startVote}
          />
        )}

        {phase.name === 'vote-pass' && (
          <PassCard
            kicker={`Vote ${phase.index + 1} of ${living.length}`}
            title={`Pass the phone to ${living[phase.index]?.name}`}
            body="The ballot is secret. Hand the phone back face down when you are done."
            action={`I'm ${living[phase.index]?.name}`}
            onPress={() => {
              resetSelection();
              setPhase({ name: 'vote-pick', index: phase.index });
            }}
          />
        )}

        {phase.name === 'vote-pick' && (
          <PickCard
            kicker={living[phase.index]?.name ?? 'Vote'}
            title="Who should leave?"
            body="Pick one living player. You cannot vote for yourself."
            options={living.filter(player => player.id !== living[phase.index]?.id)}
            selectedId={selectedId}
            onSelect={setSelectedId}
            action="Lock vote"
            onConfirm={confirmVote}
          />
        )}

        {phase.name === 'tally' && (
          <TallyCard
            players={players}
            counts={phase.counts}
            eliminated={findPlayer(phase.eliminatedId)}
            onContinue={finishDay}
          />
        )}

        {phase.name === 'end' && (
          <EndCard
            side={phase.side}
            line={phase.line}
            players={players}
            onDone={() => router.push('/dashboard' as any)}
          />
        )}
      </ScrollView>
    </View>
  );
}

function PassCard({
  kicker,
  title,
  body,
  action,
  onPress
}: {
  kicker: string;
  title: string;
  body: string;
  action: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>{kicker}</Text>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardBody}>{body}</Text>
      <Pressable style={styles.primaryButton} onPress={onPress}>
        <Text style={styles.primaryButtonText}>{action}</Text>
      </Pressable>
    </View>
  );
}

function RoleCard({
  player,
  pack,
  onHide
}: {
  player: WerewolfPlayer;
  pack: string[];
  onHide: () => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>{player.name}</Text>
      <View style={[styles.roleBadge, { borderColor: ROLE_COLOR[player.role] }]}>
        <Ionicons name={roleIcon(player.role)} size={28} color={ROLE_COLOR[player.role]} />
        <Text style={[styles.roleName, { color: ROLE_COLOR[player.role] }]}>{roleLabel(player.role)}</Text>
      </View>
      <Text style={styles.cardBody}>{roleBlurb(player.role)}</Text>
      {player.role === 'werewolf' && pack.length > 0 ? (
        <Text style={styles.packText}>Your pack: {pack.join(', ')}</Text>
      ) : null}
      <Pressable style={styles.primaryButton} onPress={onHide}>
        <Text style={styles.primaryButtonText}>Hide role</Text>
      </Pressable>
    </View>
  );
}

function PickCard({
  kicker,
  title,
  body,
  options,
  selectedId,
  onSelect,
  action,
  onConfirm
}: {
  kicker: string;
  title: string;
  body: string;
  options: WerewolfPlayer[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  action: string;
  onConfirm: () => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>{kicker}</Text>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardBody}>{body}</Text>
      <View style={styles.optionList}>
        {options.map(option => {
          const selected = option.id === selectedId;
          return (
            <Pressable
              key={option.id}
              style={[styles.option, selected && styles.optionSelected]}
              onPress={() => onSelect(option.id)}
            >
              <Text style={styles.optionText}>{option.name}</Text>
              {selected ? <Ionicons name="checkmark-circle" size={22} color={accentColor} /> : null}
            </Pressable>
          );
        })}
      </View>
      <Pressable
        style={[styles.primaryButton, !selectedId && styles.primaryButtonDisabled]}
        onPress={onConfirm}
        disabled={!selectedId}
      >
        <Text style={styles.primaryButtonText}>{action}</Text>
      </Pressable>
    </View>
  );
}

function ResultCard({
  kicker,
  title,
  body,
  tone,
  action,
  onPress
}: {
  kicker: string;
  title: string;
  body: string;
  tone: string;
  action: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>{kicker}</Text>
      <Text style={[styles.cardTitle, { color: tone }]}>{title}</Text>
      <Text style={styles.cardBody}>{body}</Text>
      <Pressable style={styles.primaryButton} onPress={onPress}>
        <Text style={styles.primaryButtonText}>{action}</Text>
      </Pressable>
    </View>
  );
}

function TallyCard({
  players,
  counts,
  eliminated,
  onContinue
}: {
  players: WerewolfPlayer[];
  counts: Record<string, number>;
  eliminated: WerewolfPlayer | null;
  onContinue: () => void;
}) {
  const ranked = [...players]
    .filter(player => (counts[player.id] ?? 0) > 0)
    .sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0));

  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>The vote</Text>
      <Text style={styles.cardTitle}>
        {eliminated ? `${eliminated.name} is voted out` : 'The vote is tied'}
      </Text>
      <Text style={styles.cardBody}>
        {eliminated
          ? `They were a ${roleLabel(eliminated.role)}.`
          : 'Nobody leaves. A tie saves every name on the ballot.'}
      </Text>
      <View style={styles.optionList}>
        {ranked.map(player => (
          <View key={player.id} style={styles.tallyRow}>
            <Text style={styles.optionText}>{player.name}</Text>
            <Text style={styles.tallyCount}>{counts[player.id]}</Text>
          </View>
        ))}
      </View>
      <Pressable style={styles.primaryButton} onPress={onContinue}>
        <Text style={styles.primaryButtonText}>{eliminated ? 'Continue' : 'Back to the night'}</Text>
      </Pressable>
    </View>
  );
}

function EndCard({
  side,
  line,
  players,
  onDone
}: {
  side: WerewolfSide;
  line: string;
  players: WerewolfPlayer[];
  onDone: () => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>Game over</Text>
      <Text style={styles.cardTitle}>
        {side === 'village' ? 'The village wins' : 'The werewolves win'}
      </Text>
      <Text style={styles.cardBody}>{line}</Text>
      <View style={styles.optionList}>
        {players.map(player => (
          <View key={player.id} style={styles.tallyRow}>
            <View style={styles.endName}>
              <Text style={styles.optionText}>{player.name}</Text>
              <Text style={styles.endMeta}>{player.alive ? 'Alive' : 'Out'}</Text>
            </View>
            <Text style={[styles.endRole, { color: ROLE_COLOR[player.role] }]}>{roleLabel(player.role)}</Text>
          </View>
        ))}
      </View>
      <Pressable style={styles.primaryButton} onPress={onDone}>
        <Text style={styles.primaryButtonText}>Back to games</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: theme.spacing.sm
  },
  headerButton: {
    width: 40,
    padding: theme.spacing.xs
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: 48
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  kicker: {
    color: accentColor,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: theme.spacing.sm
  },
  cardTitle: {
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
    marginBottom: theme.spacing.sm
  },
  cardBody: {
    color: theme.colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: theme.spacing.lg
  },
  roleBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.lg,
    marginBottom: theme.spacing.lg
  },
  roleName: {
    fontSize: 28,
    fontWeight: '800'
  },
  packText: {
    color: '#F43F5E',
    fontSize: 16,
    fontWeight: '600',
    marginTop: -8,
    marginBottom: theme.spacing.lg
  },
  optionList: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#12121C',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#2A2A40'
  },
  optionSelected: {
    borderColor: accentColor
  },
  optionText: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '600'
  },
  tallyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8
  },
  tallyCount: {
    color: accentColor,
    fontSize: 18,
    fontWeight: '800'
  },
  endName: {
    flex: 1,
    paddingRight: theme.spacing.md
  },
  endMeta: {
    color: theme.colors.textMuted,
    fontSize: 12,
    marginTop: 2
  },
  endRole: {
    fontSize: 14,
    fontWeight: '700'
  },
  primaryButton: {
    backgroundColor: accentColor,
    borderRadius: theme.borderRadius.full,
    paddingVertical: 16,
    alignItems: 'center'
  },
  primaryButtonDisabled: {
    opacity: 0.4
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700'
  }
});
