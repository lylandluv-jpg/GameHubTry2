import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlayerChips from '../src/components/PlayerChips';
import { rapidPalette } from '../src/games/rapid-fire/palette';
import { RapidFireDifficulty, RapidFireTimerOption } from '../src/games/rapid-fire/RapidFireTypes';
import {
  DEFAULT_ROUNDS,
  DEFAULT_TIMER,
  DIFFICULTIES,
  MAX_ROUNDS,
  MIN_ROUNDS,
  TIMER_OPTIONS
} from '../src/games/rapid-fire/RapidFireUtils';
import { PlayerSystem } from '../src/systems/PlayerSystem';
import { theme } from '../src/systems/ThemeSystem';
import { Player } from '../src/types';

const DIFFICULTY_OPTIONS: { id: RapidFireDifficulty; label: string; detail: string }[] = [
  { id: 'FUN', label: 'Fun & Embarrassing', detail: 'Awkward, light, and easy to say out loud' },
  { id: 'SPICY', label: 'Flirty & Spicy', detail: 'Playful romance and bold compliments' },
  { id: 'EXTREME', label: 'Extreme 18+', detail: 'Daring adult prompts for a trusted group' }
];

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export default function RapidFireChallengeSetupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ rounds?: string; difficulties?: string }>();
  const initial = useMemo(() => {
    const rounds = Number(readParam(params.rounds));
    let difficulties: RapidFireDifficulty[] = ['FUN'];
    try {
      const parsed = JSON.parse(readParam(params.difficulties)) as RapidFireDifficulty[];
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(item => DIFFICULTIES.includes(item))) {
        difficulties = parsed;
      }
    } catch {
      difficulties = ['FUN'];
    }
    return {
      rounds: Number.isInteger(rounds) && rounds >= MIN_ROUNDS && rounds <= MAX_ROUNDS ? rounds : DEFAULT_ROUNDS,
      difficulties
    };
  }, [params.rounds, params.difficulties]);

  const [players, setPlayers] = useState<Player[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [rounds, setRounds] = useState(initial.rounds);
  const [difficulties, setDifficulties] = useState<RapidFireDifficulty[]>(initial.difficulties);
  const [timer, setTimer] = useState<RapidFireTimerOption>(DEFAULT_TIMER);
  const [noRepeats, setNoRepeats] = useState(true);
  const [doublePoints, setDoublePoints] = useState(false);
  const [suddenDeath, setSuddenDeath] = useState(false);
  const [skipEnabled, setSkipEnabled] = useState(true);

  const addPlayer = () => {
    const name = playerName.trim();
    if (!name) {
      Alert.alert('Name needed', 'Enter a player name.');
      return;
    }
    if (players.some(player => player.name.toLowerCase() === name.toLowerCase())) {
      Alert.alert('Duplicate name', 'Each player needs a unique name.');
      return;
    }
    setPlayers(current => [...current, PlayerSystem.createPlayer(name)]);
    setPlayerName('');
  };

  const toggleDifficulty = (difficulty: RapidFireDifficulty) => {
    setDifficulties(current => {
      if (current.includes(difficulty)) {
        return current.length === 1 ? current : current.filter(item => item !== difficulty);
      }
      return [...current, difficulty];
    });
  };

  const start = () => {
    if (players.length < 2) {
      Alert.alert('More players', 'Rapid-Fire needs at least 2 players.');
      return;
    }
    router.push({
      pathname: '/rapid-fire-challenge',
      params: {
        players: JSON.stringify(players.map(player => ({ id: player.id, name: player.name }))),
        rounds: String(rounds),
        difficulties: JSON.stringify(difficulties),
        timer: String(timer),
        noRepeats: noRepeats ? '1' : '0',
        doublePoints: doublePoints ? '1' : '0',
        suddenDeath: suddenDeath ? '1' : '0',
        skipEnabled: skipEnabled ? '1' : '0'
      }
    } as never);
  };

  return (
    <LinearGradient colors={[rapidPalette.dark, rapidPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Player setup</Text>
          <Text style={styles.subtitle}>Add the group, then set the heat, rounds, and timer.</Text>
          <Text style={styles.notice}>Default timer is 5 seconds. Every prompt asks for 3 answers.</Text>

          <View style={styles.card}>
            <Text style={styles.section}>Players</Text>
            <View style={styles.inputRow}>
              <TextInput
                value={playerName}
                onChangeText={setPlayerName}
                placeholder="Player name"
                placeholderTextColor="rgba(255,255,255,0.45)"
                style={styles.input}
                onSubmitEditing={addPlayer}
                returnKeyType="done"
              />
              <Pressable style={styles.add} onPress={addPlayer}>
                <Text style={styles.addText}>Add</Text>
              </Pressable>
            </View>
            {players.length === 0 ? (
              <Text style={styles.empty}>Add at least 2 players.</Text>
            ) : (
              <PlayerChips
                players={players}
                onRemove={playerId => setPlayers(current => current.filter(player => player.id !== playerId))}
              />
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Difficulty</Text>
            {DIFFICULTY_OPTIONS.map(option => {
              const selected = difficulties.includes(option.id);
              return (
                <Pressable
                  key={option.id}
                  style={[styles.option, selected && styles.optionOn]}
                  onPress={() => toggleDifficulty(option.id)}
                >
                  <Text style={[styles.optionLabel, selected && styles.optionLabelOn]}>{option.label}</Text>
                  <Text style={[styles.optionDetail, selected && styles.optionLabelOn]}>{option.detail}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.card}>
            <View style={styles.stepper}>
              <Text style={styles.section}>Rounds</Text>
              <View style={styles.stepControls}>
                <Pressable style={styles.step} onPress={() => setRounds(value => Math.max(MIN_ROUNDS, value - 1))}>
                  <Text style={styles.stepText}>-</Text>
                </Pressable>
                <Text style={styles.roundCount}>{rounds}</Text>
                <Pressable style={styles.step} onPress={() => setRounds(value => Math.min(MAX_ROUNDS, value + 1))}>
                  <Text style={styles.stepText}>+</Text>
                </Pressable>
              </View>
            </View>
            <Text style={styles.section}>Timer</Text>
            <View style={styles.timerRow}>
              {TIMER_OPTIONS.map(option => {
                const selected = option === timer;
                return (
                  <Pressable
                    key={option}
                    style={[styles.timerChip, selected && styles.optionOn]}
                    onPress={() => setTimer(option)}
                  >
                    <Text style={[styles.optionLabel, selected && styles.optionLabelOn]}>{option}s</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <Toggle label="No repeated prompts" value={noRepeats} onChange={setNoRepeats} />
            <Toggle label="Double-point prompts" value={doublePoints} onChange={setDoublePoints} />
            <Toggle label="Sudden death after 3 misses" value={suddenDeath} onChange={setSuddenDeath} />
            <Toggle label="One skip per player" value={skipEnabled} onChange={setSkipEnabled} />
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable style={[styles.start, players.length < 2 && styles.startOff]} onPress={start}>
            <Text style={styles.startText}>Start Game</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (next: boolean) => void }) {
  return (
    <View style={styles.toggle}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#3A2158', true: rapidPalette.yellow }}
        thumbColor={value ? '#000000' : '#FFFFFF'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1
  },
  content: {
    padding: theme.spacing.lg,
    gap: 14
  },
  back: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900'
  },
  subtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 16
  },
  notice: {
    color: rapidPalette.yellow,
    fontWeight: '700'
  },
  card: {
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: 20,
    padding: 16,
    gap: 10
  },
  section: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 18
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  add: {
    backgroundColor: rapidPalette.yellow,
    borderRadius: 16,
    paddingHorizontal: 16,
    justifyContent: 'center'
  },
  addText: {
    color: '#000000',
    fontWeight: '900'
  },
  empty: {
    color: 'rgba(255,255,255,0.7)'
  },
  option: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
    padding: 12
  },
  optionOn: {
    backgroundColor: rapidPalette.yellow,
    borderColor: rapidPalette.yellow
  },
  optionLabel: {
    color: '#FFFFFF',
    fontWeight: '900'
  },
  optionDetail: {
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2
  },
  optionLabelOn: {
    color: '#000000'
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  stepControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  step: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 20
  },
  roundCount: {
    color: rapidPalette.yellow,
    fontWeight: '900',
    fontSize: 24,
    minWidth: 36,
    textAlign: 'center'
  },
  timerRow: {
    flexDirection: 'row',
    gap: 8
  },
  timerChip: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingVertical: 12,
    alignItems: 'center'
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  toggleLabel: {
    color: '#FFFFFF',
    fontWeight: '700',
    flex: 1
  },
  footer: {
    padding: 16
  },
  start: {
    backgroundColor: rapidPalette.yellow,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center'
  },
  startOff: {
    opacity: 0.5
  },
  startText: {
    color: '#000000',
    fontWeight: '900',
    fontSize: 18
  }
});
