import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlayerChips from '../src/components/PlayerChips';
import { CaptionSource } from '../src/games/caption-this/CaptionThisTypes';
import {
  DEFAULT_ROUNDS,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS
} from '../src/games/caption-this/CaptionThisUtils';
import { captionPalette } from '../src/games/caption-this/palette';
import { PlayerSystem } from '../src/systems/PlayerSystem';
import { theme } from '../src/systems/ThemeSystem';
import { Player } from '../src/types';

export default function CaptionThisSetupScreen() {
  const router = useRouter();
  const [players, setPlayers] = useState<Player[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);
  const [source, setSource] = useState<CaptionSource>('emoji');

  const addPlayer = () => {
    const name = playerName.trim();
    if (!name) {
      Alert.alert('Name needed', 'Enter a player name.');
      return;
    }
    if (players.length >= MAX_PLAYERS) {
      Alert.alert('Room is full', `Caption This holds ${MAX_PLAYERS} players.`);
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
      Alert.alert('More players', `Caption This needs at least ${MIN_PLAYERS} players so the vote can stay anonymous.`);
      return;
    }
    router.push({
      pathname: '/caption-this',
      params: {
        players: JSON.stringify(players.map(player => ({ id: player.id, name: player.name }))),
        rounds: String(rounds),
        source
      }
    } as never);
  };

  return (
    <LinearGradient colors={[captionPalette.dark, captionPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Player setup</Text>
          <Text style={styles.subtitle}>Add the room. Captions stay on this phone, and names come off until the vote ends.</Text>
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
            <Text style={styles.section}>Scene</Text>
            <View style={styles.modeRow}>
              <Pressable
                style={[styles.mode, source === 'emoji' && styles.modeOn]}
                onPress={() => setSource('emoji')}
              >
                <Text style={styles.modeTitle}>Emoji scene</Text>
                <Text style={styles.modeBody}>The phone shows a picture made of emoji.</Text>
              </Pressable>
              <Pressable
                style={[styles.mode, source === 'photo' && styles.modeOn]}
                onPress={() => setSource('photo')}
              >
                <Text style={styles.modeTitle}>Real photo</Text>
                <Text style={styles.modeBody}>Hold up a photo, then everyone captions it.</Text>
              </Pressable>
            </View>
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
  addText: { color: captionPalette.dark, fontWeight: '800' },
  empty: { color: 'rgba(255,255,255,0.75)' },
  modeRow: { gap: theme.spacing.sm },
  mode: {
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    padding: theme.spacing.md
  },
  modeOn: { borderColor: captionPalette.gold, backgroundColor: 'rgba(248,212,119,0.12)' },
  modeTitle: { color: '#FFFFFF', fontWeight: '800', marginBottom: 4 },
  modeBody: { color: 'rgba(255,255,255,0.78)', lineHeight: 20 },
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
  startText: { color: captionPalette.dark, fontWeight: '800', fontSize: 18 }
});
