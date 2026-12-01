import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlayerChips from '../src/components/PlayerChips';
import { ridePalette } from '../src/games/ride-the-bus/palette';
import {
  DEFAULT_RIDES,
  MAX_PLAYERS,
  MAX_RIDES,
  MIN_PLAYERS,
  MIN_RIDES
} from '../src/games/ride-the-bus/RideUtils';
import { PlayerSystem } from '../src/systems/PlayerSystem';
import { theme } from '../src/systems/ThemeSystem';
import { Player } from '../src/types';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export default function RideSetupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ rides?: string }>();
  const initialRides = useMemo(() => {
    const rides = Number(readParam(params.rides));
    return Number.isInteger(rides) && rides >= MIN_RIDES && rides <= MAX_RIDES ? rides : DEFAULT_RIDES;
  }, [params.rides]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [rides, setRides] = useState(initialRides);

  const addPlayer = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Name needed', 'Enter a player name.');
      return;
    }
    if (players.length >= MAX_PLAYERS) {
      Alert.alert('Room is full', `Ride the Bus holds ${MAX_PLAYERS} players.`);
      return;
    }
    if (players.some(player => player.name.toLowerCase() === trimmed.toLowerCase())) {
      Alert.alert('Duplicate name', 'Each player needs a unique name.');
      return;
    }
    setPlayers(current => [...current, PlayerSystem.createPlayer(trimmed)]);
    setPlayerName('');
  };

  const start = () => {
    if (players.length < MIN_PLAYERS) {
      Alert.alert('Name needed', 'Add yourself, or everyone who wants a ride.');
      return;
    }
    router.push({
      pathname: '/ride-the-bus',
      params: {
        players: JSON.stringify(players.map(player => ({ id: player.id, name: player.name }))),
        rides: String(rides)
      }
    } as never);
  };

  return (
    <LinearGradient colors={[ridePalette.dark, ridePalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Player setup</Text>
          <Text style={styles.subtitle}>
            One name is a solo ride. Add more if the phone is going around the table.
          </Text>
          <View style={styles.card}>
            <Text style={styles.section}>Players</Text>
            <View style={styles.inputRow}>
              <TextInput
                value={playerName}
                onChangeText={setPlayerName}
                placeholder="Player name"
                placeholderTextColor="rgba(255,255,255,0.45)"
                style={styles.input}
                onSubmitEditing={() => addPlayer(playerName)}
                returnKeyType="done"
              />
              <Pressable style={styles.add} onPress={() => addPlayer(playerName)}>
                <Text style={styles.addText}>Add</Text>
              </Pressable>
            </View>
            {players.length === 0 ? (
              <Pressable onPress={() => addPlayer('You')}>
                <Text style={styles.empty}>Add a name, or tap here to ride as You.</Text>
              </Pressable>
            ) : (
              <PlayerChips
                players={players}
                onRemove={playerId => setPlayers(current => current.filter(player => player.id !== playerId))}
              />
            )}
          </View>
          <View style={styles.card}>
            <View style={styles.stepper}>
              <Text style={styles.section}>Rides</Text>
              <View style={styles.stepControls}>
                <Pressable style={styles.step} onPress={() => setRides(value => Math.max(MIN_RIDES, value - 1))}>
                  <Text style={styles.stepText}>-</Text>
                </Pressable>
                <Text style={styles.roundCount}>{rides}</Text>
                <Pressable style={styles.step} onPress={() => setRides(value => Math.min(MAX_RIDES, value + 1))}>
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
  addText: { color: ridePalette.ink, fontWeight: '800' },
  empty: { color: 'rgba(255,255,255,0.7)' },
  stepper: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepControls: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: { color: ridePalette.ink, fontSize: 22, fontWeight: '800' },
  roundCount: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', minWidth: 24, textAlign: 'center' },
  footer: { padding: theme.spacing.lg },
  start: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  startOff: { opacity: 0.55 },
  startText: { color: ridePalette.ink, fontWeight: '800', fontSize: 16 }
});
