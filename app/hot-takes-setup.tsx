import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlayerChips from '../src/components/PlayerChips';
import { hotTakesPalette } from '../src/games/hot-takes/palette';
import { HotTakesHeat } from '../src/games/hot-takes/HotTakesTypes';
import {
  DEFAULT_ROUNDS,
  HEATS,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS
} from '../src/games/hot-takes/HotTakesUtils';
import { PlayerSystem } from '../src/systems/PlayerSystem';
import { theme } from '../src/systems/ThemeSystem';
import { Player } from '../src/types';

const HEAT_OPTIONS: { id: HotTakesHeat; label: string; detail: string }[] = [
  { id: 'MILD', label: 'Mild', detail: 'Food, work, and harmless hills to die on' },
  { id: 'SPICY', label: 'Spicy', detail: 'Dating, friendship, and social nerves' },
  { id: 'UNCENSORED', label: 'Uncensored 18+', detail: 'Adult opinions for a trusted room' }
];

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export default function HotTakesSetupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ rounds?: string; heats?: string }>();
  const initial = useMemo(() => {
    const rounds = Number(readParam(params.rounds));
    let heats: HotTakesHeat[] = ['MILD'];
    try {
      const parsed = JSON.parse(readParam(params.heats)) as HotTakesHeat[];
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(item => HEATS.includes(item))) {
        heats = parsed;
      }
    } catch {
      heats = ['MILD'];
    }
    return {
      rounds: Number.isInteger(rounds) && rounds >= MIN_ROUNDS && rounds <= MAX_ROUNDS ? rounds : DEFAULT_ROUNDS,
      heats
    };
  }, [params.rounds, params.heats]);

  const [players, setPlayers] = useState<Player[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [rounds, setRounds] = useState(initial.rounds);
  const [heats, setHeats] = useState<HotTakesHeat[]>(initial.heats);

  const addPlayer = () => {
    const name = playerName.trim();
    if (!name) {
      Alert.alert('Name needed', 'Enter a player name.');
      return;
    }
    if (players.length >= MAX_PLAYERS) {
      Alert.alert('Room is full', `Hot Takes holds ${MAX_PLAYERS} players.`);
      return;
    }
    if (players.some(player => player.name.toLowerCase() === name.toLowerCase())) {
      Alert.alert('Duplicate name', 'Each player needs a unique name.');
      return;
    }
    setPlayers(current => [...current, PlayerSystem.createPlayer(name)]);
    setPlayerName('');
  };

  const toggleHeat = (heat: HotTakesHeat) => {
    setHeats(current => {
      if (current.includes(heat)) {
        return current.length === 1 ? current : current.filter(item => item !== heat);
      }
      return [...current, heat];
    });
  };

  const start = () => {
    if (players.length < MIN_PLAYERS) {
      Alert.alert('More players', `Hot Takes needs at least ${MIN_PLAYERS} players so a minority can exist.`);
      return;
    }
    router.push({
      pathname: '/hot-takes',
      params: {
        players: JSON.stringify(players.map(player => ({ id: player.id, name: player.name }))),
        rounds: String(rounds),
        heats: JSON.stringify(heats)
      }
    } as never);
  };

  return (
    <LinearGradient colors={[hotTakesPalette.dark, hotTakesPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Player setup</Text>
          <Text style={styles.subtitle}>Add the room, then set the heat. Votes stay on this phone.</Text>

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
              <Text style={styles.empty}>Add at least {MIN_PLAYERS} players.</Text>
            ) : (
              <PlayerChips
                players={players}
                onRemove={playerId => setPlayers(current => current.filter(player => player.id !== playerId))}
              />
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Heat</Text>
            {HEAT_OPTIONS.map(option => {
              const selected = heats.includes(option.id);
              return (
                <Pressable
                  key={option.id}
                  style={[styles.option, selected && styles.optionOn]}
                  onPress={() => toggleHeat(option.id)}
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
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable style={[styles.start, players.length < MIN_PLAYERS && styles.startOff]} onPress={start}>
            <Text style={styles.startText}>Start Game</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl
  },
  back: {
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: theme.spacing.md
  },
  title: {
    ...theme.typography.h1,
    color: '#FFFFFF'
  },
  subtitle: {
    color: 'rgba(255,255,255,0.86)',
    marginBottom: theme.spacing.lg
  },
  card: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  section: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18,
    marginBottom: theme.spacing.sm
  },
  inputRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm
  },
  add: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    justifyContent: 'center'
  },
  addText: {
    color: hotTakesPalette.dark,
    fontWeight: '800'
  },
  empty: {
    color: 'rgba(255,255,255,0.75)'
  },
  option: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm
  },
  optionOn: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF'
  },
  optionLabel: {
    color: '#FFFFFF',
    fontWeight: '800'
  },
  optionLabelOn: {
    color: hotTakesPalette.dark
  },
  optionDetail: {
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  stepControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md
  },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700'
  },
  roundCount: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    minWidth: 28,
    textAlign: 'center'
  },
  footer: {
    padding: theme.spacing.lg
  },
  start: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  startOff: {
    opacity: 0.55
  },
  startText: {
    color: hotTakesPalette.dark,
    fontWeight: '800',
    fontSize: 18
  }
});
