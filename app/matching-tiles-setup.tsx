import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import PlayerChips from '../src/components/PlayerChips';
import { PlayerSystem } from '../src/systems/PlayerSystem';
import { theme } from '../src/systems/ThemeSystem';
import { Player } from '../src/types';
import {
  ChallengeDifficulty
} from '../src/games/matching-tiles/MatchingTilesTypes';
import { DEFAULT_PAIR_COUNT } from '../src/games/matching-tiles/MatchingTilesUtils';
import { matchingPalette } from '../src/games/matching-tiles/palette';

const PAIR_OPTIONS = [6, 8, 10, 12];
const DIFFICULTY_OPTIONS: { id: ChallengeDifficulty; label: string; detail: string }[] = [
  { id: 'FLIRTY', label: 'Flirty', detail: 'Compliments, jokes, and light romance' },
  { id: 'SPICY', label: 'Spicy', detail: 'Kissing and playful intimacy, always consensual' },
  { id: 'EXTREME', label: 'Extreme 18+', detail: 'Bolder couple challenges you can still skip' }
];

export default function MatchingTilesSetupScreen() {
  const router = useRouter();
  const [players, setPlayers] = useState<Player[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [pairCount, setPairCount] = useState(DEFAULT_PAIR_COUNT);
  const [difficulties, setDifficulties] = useState<ChallengeDifficulty[]>(['FLIRTY']);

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

  const toggleDifficulty = (difficulty: ChallengeDifficulty) => {
    setDifficulties(current => {
      if (current.includes(difficulty)) {
        if (current.length === 1) {
          return current;
        }
        return current.filter(item => item !== difficulty);
      }
      return [...current, difficulty];
    });
  };

  const start = () => {
    if (players.length < 2) {
      Alert.alert('More players', 'Matching Tiles needs at least 2 players.');
      return;
    }
    router.push({
      pathname: '/matching-tiles',
      params: {
        players: JSON.stringify(players.map(player => ({ id: player.id, name: player.name }))),
        pairCount: String(pairCount),
        difficulties: JSON.stringify(difficulties)
      }
    } as never);
  };

  return (
    <LinearGradient colors={[matchingPalette.dark, matchingPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Player setup</Text>
          <Text style={styles.subtitle}>Add the group, then choose the board and heat level.</Text>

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
            <Text style={styles.section}>Tile pairs</Text>
            <View style={styles.choiceRow}>
              {PAIR_OPTIONS.map(option => {
                const selected = option === pairCount;
                return (
                  <Pressable
                    key={option}
                    style={[styles.choice, selected && styles.choiceOn]}
                    onPress={() => setPairCount(option)}
                  >
                    <Text style={[styles.choiceText, selected && styles.choiceTextOn]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Difficulty</Text>
            <Text style={styles.hint}>Pick one level or combine them.</Text>
            {DIFFICULTY_OPTIONS.map(option => {
              const selected = difficulties.includes(option.id);
              return (
                <Pressable
                  key={option.id}
                  style={[styles.diff, selected && styles.diffOn]}
                  onPress={() => toggleDifficulty(option.id)}
                >
                  <Text style={[styles.diffLabel, selected && styles.diffLabelOn]}>{option.label}</Text>
                  <Text style={[styles.diffDetail, selected && styles.diffDetailOn]}>{option.detail}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable
            style={[styles.primary, players.length < 2 && styles.primaryDisabled]}
            onPress={start}
          >
            <Text style={styles.primaryText}>Start Game</Text>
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
    paddingBottom: theme.spacing.xl,
    gap: theme.spacing.md
  },
  back: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  title: {
    ...theme.typography.h1,
    color: '#FFFFFF'
  },
  subtitle: {
    color: 'rgba(255,255,255,0.8)',
    marginBottom: theme.spacing.sm
  },
  card: {
    backgroundColor: 'rgba(59, 21, 112, 0.92)',
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: 'rgba(245, 193, 108, 0.45)',
    padding: theme.spacing.md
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
    marginBottom: theme.spacing.sm
  },
  input: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 8, 31, 0.35)',
    color: '#FFFFFF',
    paddingHorizontal: 16,
    minHeight: 48
  },
  add: {
    backgroundColor: matchingPalette.yellow,
    borderRadius: 999,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center'
  },
  addText: {
    color: matchingPalette.ink,
    fontWeight: '900'
  },
  empty: {
    color: 'rgba(255,255,255,0.7)'
  },
  choiceRow: {
    flexDirection: 'row',
    gap: 8
  },
  choice: {
    flex: 1,
    minHeight: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)'
  },
  choiceOn: {
    backgroundColor: matchingPalette.yellow,
    borderColor: matchingPalette.yellow
  },
  choiceText: {
    color: '#FFFFFF',
    fontWeight: '800'
  },
  choiceTextOn: {
    color: matchingPalette.ink
  },
  hint: {
    color: 'rgba(255,255,255,0.7)',
    marginBottom: theme.spacing.sm
  },
  diff: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    padding: 12,
    marginBottom: 8
  },
  diffOn: {
    backgroundColor: matchingPalette.yellow,
    borderColor: matchingPalette.yellow
  },
  diffLabel: {
    color: '#FFFFFF',
    fontWeight: '800'
  },
  diffLabelOn: {
    color: matchingPalette.ink
  },
  diffDetail: {
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2
  },
  diffDetailOn: {
    color: 'rgba(20, 8, 31, 0.75)'
  },
  footer: {
    padding: theme.spacing.lg
  },
  primary: {
    backgroundColor: matchingPalette.yellow,
    borderRadius: 999,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryDisabled: {
    opacity: 0.55
  },
  primaryText: {
    color: matchingPalette.ink,
    fontWeight: '900',
    fontSize: 18
  }
});
