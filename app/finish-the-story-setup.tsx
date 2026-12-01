import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlayerChips from '../src/components/PlayerChips';
import { storyPalette } from '../src/games/finish-the-story/palette';
import {
  DEFAULT_LAPS,
  MAX_LAPS,
  MAX_PLAYERS,
  MIN_LAPS,
  MIN_PLAYERS
} from '../src/games/finish-the-story/StoryUtils';
import { PlayerSystem } from '../src/systems/PlayerSystem';
import { theme } from '../src/systems/ThemeSystem';
import { Player } from '../src/types';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export default function StorySetupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ laps?: string }>();
  const initialLaps = useMemo(() => {
    const laps = Number(readParam(params.laps));
    return Number.isInteger(laps) && laps >= MIN_LAPS && laps <= MAX_LAPS ? laps : DEFAULT_LAPS;
  }, [params.laps]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [laps, setLaps] = useState(initialLaps);

  const addPlayer = () => {
    const name = playerName.trim();
    if (!name) {
      Alert.alert('Name needed', 'Enter a player name.');
      return;
    }
    if (players.length >= MAX_PLAYERS) {
      Alert.alert('Room is full', `Finish the Story holds ${MAX_PLAYERS} players.`);
      return;
    }
    if (players.some(player => player.name.toLowerCase() === name.toLowerCase())) {
      Alert.alert('Duplicate name', 'Each player needs a unique name.');
      return;
    }
    setPlayers(current => [...current, PlayerSystem.createPlayer(name)]);
    setPlayerName('');
  };

  const start = () => {
    if (players.length < MIN_PLAYERS) {
      Alert.alert('More players', `Finish the Story needs at least ${MIN_PLAYERS} players.`);
      return;
    }
    router.push({
      pathname: '/finish-the-story',
      params: {
        players: JSON.stringify(players.map(player => ({ id: player.id, name: player.name }))),
        laps: String(laps)
      }
    } as never);
  };

  return (
    <LinearGradient colors={[storyPalette.dark, storyPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Player setup</Text>
          <Text style={styles.subtitle}>Add the writers in the order they should take the phone.</Text>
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
            <View style={styles.stepper}>
              <Text style={styles.section}>Laps</Text>
              <View style={styles.stepControls}>
                <Pressable style={styles.step} onPress={() => setLaps(value => Math.max(MIN_LAPS, value - 1))}>
                  <Text style={styles.stepText}>-</Text>
                </Pressable>
                <Text style={styles.roundCount}>{laps}</Text>
                <Pressable style={styles.step} onPress={() => setLaps(value => Math.min(MAX_LAPS, value + 1))}>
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
    backgroundColor: storyPalette.gold,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    justifyContent: 'center'
  },
  addText: { color: storyPalette.ink, fontWeight: '800' },
  empty: { color: 'rgba(255,255,255,0.7)' },
  stepper: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepControls: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: storyPalette.gold,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: { color: storyPalette.ink, fontSize: 22, fontWeight: '800' },
  roundCount: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', minWidth: 24, textAlign: 'center' },
  footer: { padding: theme.spacing.lg },
  start: {
    backgroundColor: storyPalette.gold,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  startOff: { opacity: 0.55 },
  startText: { color: storyPalette.ink, fontWeight: '800', fontSize: 16 }
});
