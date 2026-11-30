import { useRouter } from 'expo-router';
import React, { useState } from 'react';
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
import { PlayerSystem } from '../src/systems/PlayerSystem';
import { theme } from '../src/systems/ThemeSystem';
import { Player } from '../src/types';
import {
  DEFAULT_CHARACTER_LIMIT,
  DEFAULT_ROUNDS,
  DEFAULT_SCORING,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
  RoastDifficulty
} from '../src/games/anonymous-roast-battle/engine/RoastTypes';
import { roastPalette } from '../src/games/anonymous-roast-battle/palette';

const STYLES: { id: RoastDifficulty; label: string; detail: string }[] = [
  { id: 'FRIENDLY', label: 'Friendly', detail: 'Light teasing and funny observations' },
  { id: 'SAVAGE', label: 'Savage', detail: 'Sharper sarcasm, still a party game' },
  { id: 'UNCENSORED', label: 'Uncensored 18+', detail: 'Adult humour. Cheeky, never cruel' }
];

const LIMITS = [100, 150, 200];

export default function AnonymousRoastBattleSetupScreen() {
  const router = useRouter();
  const [players, setPlayers] = useState<Player[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);
  const [difficulties, setDifficulties] = useState<RoastDifficulty[]>(['FRIENDLY']);
  const [adultContent, setAdultContent] = useState(false);
  const [characterLimit, setCharacterLimit] = useState(DEFAULT_CHARACTER_LIMIT);
  const [allowSkip, setAllowSkip] = useState(true);
  const [guestCanVote, setGuestCanVote] = useState(false);
  const [guestCanSubmit, setGuestCanSubmit] = useState(false);
  const [revealIdentities, setRevealIdentities] = useState(true);
  const [sound, setSound] = useState(true);
  const [haptics, setHaptics] = useState(true);
  const [winnerPoints, setWinnerPoints] = useState(DEFAULT_SCORING.winnerPoints);
  const [secondPoints, setSecondPoints] = useState(DEFAULT_SCORING.secondPoints);
  const [participationPoints, setParticipationPoints] = useState(DEFAULT_SCORING.participationPoints);

  const addPlayer = () => {
    const name = playerName.trim();
    if (!name) {
      Alert.alert('Name needed', 'Enter a player name.');
      return;
    }
    if (players.length >= MAX_PLAYERS) {
      Alert.alert('Full table', `This roast holds ${MAX_PLAYERS} players.`);
      return;
    }
    if (players.some(player => player.name.toLowerCase() === name.toLowerCase())) {
      Alert.alert('Duplicate name', 'Each player needs a unique name.');
      return;
    }
    setPlayers(current => [...current, PlayerSystem.createPlayer(name)]);
    setPlayerName('');
  };

  const toggleDifficulty = (difficulty: RoastDifficulty) => {
    if (difficulty === 'UNCENSORED' && !adultContent) {
      return;
    }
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

  const setAdult = (enabled: boolean) => {
    setAdultContent(enabled);
    if (!enabled) {
      setDifficulties(current => {
        const next = current.filter(item => item !== 'UNCENSORED');
        return next.length > 0 ? next : ['FRIENDLY'];
      });
    }
  };

  const continueGame = () => {
    const cleaned = players.map(player => ({ ...player, name: player.name.trim() }));
    if (cleaned.length < MIN_PLAYERS) {
      Alert.alert('More players', `Anonymous Roast Battle needs at least ${MIN_PLAYERS} players.`);
      return;
    }
    if (cleaned.some(player => !player.name)) {
      Alert.alert('Name needed', 'Every player needs a name.');
      return;
    }
    if (new Set(cleaned.map(player => player.name.toLowerCase())).size !== cleaned.length) {
      Alert.alert('Duplicate name', 'Each player needs a unique name.');
      return;
    }
    if (winnerPoints < secondPoints || secondPoints < participationPoints) {
      Alert.alert('Scoring', 'Winner points should be at least second place, and second at least the rest.');
      return;
    }
    router.push({
      pathname: '/anonymous-roast-battle',
      params: {
        players: JSON.stringify(cleaned.map(player => ({ id: player.id, name: player.name }))),
        totalRounds: String(rounds),
        difficulties: JSON.stringify(difficulties),
        characterLimit: String(characterLimit),
        allowSkip: String(allowSkip),
        guestCanVote: String(guestCanVote),
        guestCanSubmit: String(guestCanSubmit),
        revealIdentities: String(revealIdentities),
        winnerPoints: String(winnerPoints),
        secondPoints: String(secondPoints),
        participationPoints: String(participationPoints),
        sound: String(sound),
        haptics: String(haptics)
      }
    } as never);
  };

  return (
    <LinearGradient colors={[roastPalette.dark, roastPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Player setup</Text>
          <Text style={styles.subtitle}>Add the group, then choose how savage tonight gets.</Text>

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
              players.map(player => (
                <View key={player.id} style={styles.playerRow}>
                  <TextInput
                    value={player.name}
                    onChangeText={name => {
                      setPlayers(current => current.map(item => (
                        item.id === player.id ? { ...item, name } : item
                      )));
                    }}
                    style={styles.playerInput}
                  />
                  <Pressable onPress={() => setPlayers(current => current.filter(item => item.id !== player.id))}>
                    <Text style={styles.remove}>Remove</Text>
                  </Pressable>
                </View>
              ))
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Rounds</Text>
            <View style={styles.stepper}>
              <Pressable style={styles.step} onPress={() => setRounds(value => Math.max(MIN_ROUNDS, value - 1))}>
                <Text style={styles.stepText}>-</Text>
              </Pressable>
              <Text style={styles.stepValue}>{rounds}</Text>
              <Pressable style={styles.step} onPress={() => setRounds(value => Math.min(MAX_ROUNDS, value + 1))}>
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.switchRow}>
              <Text style={styles.section}>Adult content 18+</Text>
              <Switch
                value={adultContent}
                onValueChange={setAdult}
                trackColor={{ false: '#3A2158', true: roastPalette.gold }}
                thumbColor={adultContent ? roastPalette.yellow : '#FFFFFF'}
              />
            </View>
            <Text style={styles.hint}>Turn this on before choosing Uncensored. Friendly and Savage stay available.</Text>
            {STYLES.map(option => {
              const locked = option.id === 'UNCENSORED' && !adultContent;
              const selected = difficulties.includes(option.id);
              return (
                <Pressable
                  key={option.id}
                  style={[styles.diff, selected && styles.diffOn, locked && styles.locked]}
                  onPress={() => toggleDifficulty(option.id)}
                >
                  <Text style={[styles.diffLabel, selected && styles.diffLabelOn]}>
                    {option.label}{locked ? ' · locked' : ''}
                  </Text>
                  <Text style={[styles.diffDetail, selected && styles.diffDetailOn]}>{option.detail}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Character limit</Text>
            <View style={styles.choiceRow}>
              {LIMITS.map(option => {
                const selected = option === characterLimit;
                return (
                  <Pressable
                    key={option}
                    style={[styles.choice, selected && styles.choiceOn]}
                    onPress={() => setCharacterLimit(option)}
                  >
                    <Text style={[styles.choiceText, selected && styles.choiceTextOn]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <Toggle label="Allow skipped submissions" value={allowSkip} onChange={setAllowSkip} />
            <Toggle label="Guest of honor can submit" value={guestCanSubmit} onChange={setGuestCanSubmit} />
            <Toggle label="Guest of honor can vote" value={guestCanVote} onChange={setGuestCanVote} />
            <Toggle label="Reveal authors after voting" value={revealIdentities} onChange={setRevealIdentities} />
            <Toggle label="Sound" value={sound} onChange={setSound} />
            <Toggle label="Haptics" value={haptics} onChange={setHaptics} />
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Scoring</Text>
            <ScoreStep label="Most votes" value={winnerPoints} onChange={setWinnerPoints} />
            <ScoreStep label="Second place" value={secondPoints} onChange={setSecondPoints} />
            <ScoreStep label="Other roasts" value={participationPoints} onChange={setParticipationPoints} />
            <Text style={styles.hint}>Ties share the higher prize. Skipped roasts score 0.</Text>
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable
            style={[styles.primary, players.length < MIN_PLAYERS && styles.primaryDisabled]}
            onPress={continueGame}
          >
            <Text style={styles.primaryText}>CONTINUE</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

function Toggle({
  label,
  value,
  onChange
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.switchRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#3A2158', true: roastPalette.gold }}
        thumbColor={value ? roastPalette.yellow : '#FFFFFF'}
      />
    </View>
  );
}

function ScoreStep({
  label,
  value,
  onChange
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <View style={styles.scoreRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable style={styles.step} onPress={() => onChange(Math.max(0, value - 1))}>
          <Text style={styles.stepText}>-</Text>
        </Pressable>
        <Text style={styles.stepValue}>{value}</Text>
        <Pressable style={styles.step} onPress={() => onChange(Math.min(20, value + 1))}>
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>
    </View>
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
    color: 'rgba(255,255,255,0.8)'
  },
  card: {
    backgroundColor: 'rgba(59, 21, 112, 0.92)',
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    padding: theme.spacing.md,
    gap: theme.spacing.sm
  },
  section: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18
  },
  inputRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm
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
    backgroundColor: roastPalette.yellow,
    borderRadius: 999,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center'
  },
  addText: {
    color: roastPalette.ink,
    fontWeight: '900'
  },
  empty: {
    color: 'rgba(255,255,255,0.75)'
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm
  },
  playerInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(20, 8, 31, 0.35)',
    color: '#FFFFFF',
    paddingHorizontal: 12
  },
  remove: {
    color: '#FF8A80',
    fontWeight: '800'
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm
  },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: roastPalette.yellow,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: {
    color: roastPalette.ink,
    fontWeight: '900',
    fontSize: 20
  },
  stepValue: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 20,
    minWidth: 28,
    textAlign: 'center'
  },
  hint: {
    color: 'rgba(255,255,255,0.72)'
  },
  diff: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    padding: theme.spacing.sm
  },
  diffOn: {
    backgroundColor: roastPalette.yellow,
    borderColor: roastPalette.yellow
  },
  locked: {
    opacity: 0.45
  },
  diffLabel: {
    color: '#FFFFFF',
    fontWeight: '800'
  },
  diffLabelOn: {
    color: roastPalette.ink
  },
  diffDetail: {
    color: 'rgba(255,255,255,0.75)'
  },
  diffDetailOn: {
    color: roastPalette.ink
  },
  choiceRow: {
    flexDirection: 'row',
    gap: 8
  },
  choice: {
    flex: 1,
    minHeight: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)'
  },
  choiceOn: {
    backgroundColor: roastPalette.yellow,
    borderColor: roastPalette.yellow
  },
  choiceText: {
    color: '#FFFFFF',
    fontWeight: '800'
  },
  choiceTextOn: {
    color: roastPalette.ink
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md
  },
  toggleLabel: {
    color: '#FFFFFF',
    fontWeight: '700',
    flex: 1
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  footer: {
    padding: theme.spacing.lg
  },
  primary: {
    backgroundColor: roastPalette.yellow,
    borderRadius: 999,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryDisabled: {
    opacity: 0.5
  },
  primaryText: {
    color: roastPalette.ink,
    fontWeight: '900',
    fontSize: 18
  }
});
