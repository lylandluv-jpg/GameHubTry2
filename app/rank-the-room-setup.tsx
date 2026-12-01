import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlayerChips from '../src/components/PlayerChips';
import { rankTheRoomPalette } from '../src/games/rank-the-room/palette';
import { DEFAULT_ROUNDS, MAX_PLAYERS, MAX_ROUNDS, MIN_PLAYERS, MIN_ROUNDS } from '../src/games/rank-the-room/RankTheRoomUtils';
import { PlayerSystem } from '../src/systems/PlayerSystem';
import { theme } from '../src/systems/ThemeSystem';
import { Player } from '../src/types';

function readParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

export default function RankTheRoomSetupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ rounds?: string }>();
  const initialRounds = useMemo(() => {
    const rounds = Number(readParam(params.rounds));
    return Number.isInteger(rounds) && rounds >= MIN_ROUNDS && rounds <= MAX_ROUNDS ? rounds : DEFAULT_ROUNDS;
  }, [params.rounds]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [rounds, setRounds] = useState(initialRounds);

  const addPlayer = () => {
    const name = playerName.trim();
    if (!name) {
      Alert.alert('Name needed', 'Enter a player name.');
      return;
    }
    if (players.length >= MAX_PLAYERS) {
      Alert.alert('Room is full', `This game holds ${MAX_PLAYERS} players.`);
      return;
    }
    if (players.some(p => p.name.toLowerCase() === name.toLowerCase())) {
      Alert.alert('Duplicate name', 'Each player needs a unique name.');
      return;
    }
    setPlayers(c => [...c, PlayerSystem.createPlayer(name)]);
    setPlayerName('');
  };

  const start = () => {
    if (players.length < MIN_PLAYERS) {
      Alert.alert('More players', `Add at least ${MIN_PLAYERS} players.`);
      return;
    }
    router.push({
      pathname: '/rank-the-room',
      params: {
        players: JSON.stringify(players.map(p => ({ id: p.id, name: p.name }))),
        rounds: String(rounds)
      }
    } as never);
  };

  return (
    <LinearGradient colors={[rankTheRoomPalette.dark, rankTheRoomPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}><Text style={styles.back}>Back</Text></Pressable>
          <Text style={styles.title}>Player setup</Text>
          <Text style={styles.subtitle}>Everyone will secretly order everyone else. No arguing yet.</Text>
          <View style={styles.card}>
            <Text style={styles.section}>Players</Text>
            <View style={styles.inputRow}>
              <TextInput value={playerName} onChangeText={setPlayerName} placeholder="Player name" placeholderTextColor="rgba(255,255,255,0.45)" style={styles.input} onSubmitEditing={addPlayer} returnKeyType="done" />
              <Pressable style={styles.add} onPress={addPlayer}><Text style={styles.addText}>Add</Text></Pressable>
            </View>
            {players.length === 0 ? (
              <Text style={styles.empty}>Add at least {MIN_PLAYERS} players.</Text>
            ) : (
              <PlayerChips players={players} onRemove={id => setPlayers(c => c.filter(p => p.id !== id))} />
            )}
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
  fill: { flex: 1 }, content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  back: { color: '#FFF', fontWeight: '700', marginBottom: theme.spacing.md },
  title: { ...theme.typography.h1, color: '#FFF' },
  subtitle: { color: 'rgba(255,255,255,0.86)', marginBottom: theme.spacing.lg },
  card: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: theme.borderRadius.lg, padding: theme.spacing.lg, marginBottom: theme.spacing.md },
  section: { color: '#FFF', fontWeight: '800', fontSize: 18, marginBottom: theme.spacing.sm },
  inputRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  input: { flex: 1, color: '#FFF', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: theme.borderRadius.md, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm },
  add: { backgroundColor: '#FFF', borderRadius: theme.borderRadius.md, paddingHorizontal: theme.spacing.md, justifyContent: 'center' },
  addText: { color: rankTheRoomPalette.ink, fontWeight: '800' },
  empty: { color: 'rgba(255,255,255,0.7)' },
  footer: { padding: theme.spacing.lg },
  start: { backgroundColor: '#FFF', borderRadius: theme.borderRadius.md, paddingVertical: theme.spacing.md, alignItems: 'center' },
  startOff: { opacity: 0.55 },
  startText: { color: rankTheRoomPalette.ink, fontWeight: '800', fontSize: 16 }
});