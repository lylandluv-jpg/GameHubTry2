import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlayerChips from '../src/components/PlayerChips';
import { twentyQuestionsPalette } from '../src/games/twenty-questions/palette';
import { SecretCategory, TimerOption } from '../src/games/twenty-questions/TwentyQuestionsTypes';
import {
  CATEGORIES,
  DEFAULT_ROUNDS,
  DEFAULT_TIMER,
  isTimerOption,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  TIMER_OPTIONS
} from '../src/games/twenty-questions/TwentyQuestionsUtils';
import { PlayerSystem } from '../src/systems/PlayerSystem';
import { theme } from '../src/systems/ThemeSystem';
import { Player } from '../src/types';

const CATEGORY_OPTIONS: { id: SecretCategory; label: string; detail: string }[] = [
  { id: 'PEOPLE', label: 'People', detail: 'Characters, jobs, and creatures' },
  { id: 'PLACES', label: 'Places', detail: 'Rooms, cities, and far-off spots' },
  { id: 'THINGS', label: 'Things', detail: 'Objects you can picture' }
];

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export default function TwentyQuestionsSetupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ rounds?: string; categories?: string; timer?: string }>();
  const initial = useMemo(() => {
    const rounds = Number(readParam(params.rounds));
    const timer = Number(readParam(params.timer));
    let categories: SecretCategory[] = ['PEOPLE', 'PLACES', 'THINGS'];
    try {
      const parsed = JSON.parse(readParam(params.categories)) as SecretCategory[];
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(item => CATEGORIES.includes(item))) {
        categories = parsed;
      }
    } catch {
      categories = ['PEOPLE', 'PLACES', 'THINGS'];
    }
    return {
      rounds: Number.isInteger(rounds) && rounds >= MIN_ROUNDS && rounds <= MAX_ROUNDS ? rounds : DEFAULT_ROUNDS,
      categories,
      timer: isTimerOption(timer) ? timer : DEFAULT_TIMER
    };
  }, [params.rounds, params.categories, params.timer]);

  const [players, setPlayers] = useState<Player[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [rounds, setRounds] = useState(initial.rounds);
  const [categories, setCategories] = useState<SecretCategory[]>(initial.categories);
  const [timer, setTimer] = useState<TimerOption>(initial.timer);

  const addPlayer = () => {
    const name = playerName.trim();
    if (!name) {
      Alert.alert('Name needed', 'Enter a player name.');
      return;
    }
    if (players.length >= MAX_PLAYERS) {
      Alert.alert('Room is full', `20 Questions holds ${MAX_PLAYERS} players.`);
      return;
    }
    if (players.some(player => player.name.toLowerCase() === name.toLowerCase())) {
      Alert.alert('Duplicate name', 'Each player needs a unique name.');
      return;
    }
    setPlayers(current => [...current, PlayerSystem.createPlayer(name)]);
    setPlayerName('');
  };

  const toggleCategory = (category: SecretCategory) => {
    setCategories(current => {
      if (current.includes(category)) {
        return current.length === 1 ? current : current.filter(item => item !== category);
      }
      return [...current, category];
    });
  };

  const start = () => {
    if (players.length < MIN_PLAYERS) {
      Alert.alert('More players', '20 Questions needs a keeper and at least one guesser.');
      return;
    }
    router.push({
      pathname: '/twenty-questions',
      params: {
        players: JSON.stringify(players.map(player => ({ id: player.id, name: player.name }))),
        rounds: String(rounds),
        categories: JSON.stringify(categories),
        timer: String(timer)
      }
    } as never);
  };

  return (
    <LinearGradient colors={[twentyQuestionsPalette.dark, twentyQuestionsPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Player setup</Text>
          <Text style={styles.subtitle}>The first player keeps the secret. The role rotates each round.</Text>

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
            <Text style={styles.section}>Deck</Text>
            {CATEGORY_OPTIONS.map(option => {
              const selected = categories.includes(option.id);
              return (
                <Pressable
                  key={option.id}
                  style={[styles.option, selected && styles.optionOn]}
                  onPress={() => toggleCategory(option.id)}
                >
                  <Text style={[styles.optionLabel, selected && styles.optionLabelOn]}>{option.label}</Text>
                  <Text style={[styles.optionDetail, selected && styles.optionLabelOn]}>{option.detail}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Shared timer</Text>
            <View style={styles.choiceRow}>
              {TIMER_OPTIONS.map(option => {
                const selected = option === timer;
                return (
                  <Pressable key={option} style={[styles.chip, selected && styles.optionOn]} onPress={() => setTimer(option)}>
                    <Text style={[styles.optionLabel, selected && styles.optionLabelOn]}>{option}s</Text>
                  </Pressable>
                );
              })}
            </View>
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
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  back: { color: '#FFFFFF', fontWeight: '700', marginBottom: theme.spacing.md },
  title: { ...theme.typography.h1, color: '#FFFFFF' },
  subtitle: { color: 'rgba(255,255,255,0.86)', marginBottom: theme.spacing.lg },
  card: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  section: { color: '#FFFFFF', fontWeight: '800', fontSize: 18, marginBottom: theme.spacing.sm },
  inputRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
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
  addText: { color: twentyQuestionsPalette.dark, fontWeight: '800' },
  empty: { color: 'rgba(255,255,255,0.75)' },
  option: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm
  },
  optionOn: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  optionLabel: { color: '#FFFFFF', fontWeight: '800' },
  optionLabelOn: { color: twentyQuestionsPalette.dark },
  optionDetail: { color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  choiceRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  chip: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm
  },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepControls: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  roundCount: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', minWidth: 28, textAlign: 'center' },
  footer: { padding: theme.spacing.lg },
  start: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  startOff: { opacity: 0.55 },
  startText: { color: twentyQuestionsPalette.dark, fontWeight: '800', fontSize: 18 }
});
