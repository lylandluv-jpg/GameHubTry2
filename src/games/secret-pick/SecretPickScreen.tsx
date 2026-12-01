import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  advance,
  confirmPass,
  createGame,
  lockPick,
  peek,
  publicView,
  resetGame,
  startPicking
} from './SecretPickEngine';
import { SecretPickConfig, SecretPickGameState, SecretPickPublicView } from './SecretPickTypes';
import { MAX_ROUNDS, MIN_ROUNDS } from './SecretPickUtils';
import { secretPickPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): SecretPickConfig | null {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const rounds = Number(readParam(params.rounds));
    if (!Array.isArray(players) || !Number.isInteger(rounds) || rounds < MIN_ROUNDS || rounds > MAX_ROUNDS) {
      return null;
    }
    return { players, totalRounds: rounds };
  } catch {
    return null;
  }
}

export default function SecretPickScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<SecretPickGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);

  useEffect(() => {
    if (!config) {
      setError('This game setup is missing. Go back and start again.');
      setState(null);
      return;
    }
    try {
      setState(createGame(config));
      setError(null);
    } catch (caught) {
      setState(null);
      setError(caught instanceof Error ? caught.message : 'Could not start Secret Pick');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[secretPickPalette.dark, secretPickPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Secret Pick</Text>
          <Text style={styles.body}>{error ?? 'Loading...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}><Text style={styles.primaryText}>Back</Text></Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: SecretPickGameState) => SecretPickGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[secretPickPalette.dark, '#2E1065']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}><Text style={styles.back}>Main menu</Text></Pressable>
          <Text style={styles.round}>{view.phase === 'GAME_OVER' ? 'Recap' : `Round ${view.currentRound} / ${view.totalRounds}`}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {view.phase === 'PROMPT' && view.prompt && (
            <Prompt prompt={view.prompt} onStart={() => act(startPicking)} />
          )}
          {view.phase === 'COVER' && view.pickerName && (
            <Cover name={view.pickerName} onReady={() => act(confirmPass)} />
          )}
          {view.phase === 'PICK' && view.pickerName && view.prompt && (
            <Pick
              name={view.pickerName}
              prompt={view.prompt}
              options={view.options}
              message={message}
              onPick={id => act(current => lockPick(current, id))}
            />
          )}
          {view.phase === 'SPOTLIGHT' && (
            <Spotlight
              view={view}
              message={message}
              last={view.currentRound >= view.totalRounds}
              onPeek={id => act(current => peek(current, id))}
              onNext={() => act(advance)}
            />
          )}
          {view.phase === 'GAME_OVER' && (
            <GameOver
              view={view}
              onAgain={() => setState(current => (current ? resetGame(current) : current))}
              onMenu={() => setExitOpen(true)}
            />
          )}
        </ScrollView>
        <ExitModal visible={exitOpen} onCancel={() => setExitOpen(false)} onConfirm={leave} />
      </SafeAreaView>
    </LinearGradient>
  );
}

function Prompt({ prompt, onStart }: { prompt: string; onStart: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>SECRET PICK</Text>
      <Text style={styles.hero}>{prompt}</Text>
      <Text style={styles.body}>Everyone taps one name. Only a mutual pick gets the spotlight.</Text>
      <Pressable style={styles.primary} onPress={onStart}><Text style={styles.primaryText}>Start secret picks</Text></Pressable>
    </View>
  );
}

function Cover({ name, onReady }: { name: string; onReady: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>LOOK AWAY</Text>
      <Text style={styles.hero}>Pass the phone to {name}</Text>
      <Text style={styles.body}>The last pick is hidden.</Text>
      <Pressable style={styles.primary} onPress={onReady}><Text style={styles.primaryText}>I&apos;m {name}</Text></Pressable>
    </View>
  );
}

function Pick({
  name,
  prompt,
  options,
  message,
  onPick
}: {
  name: string;
  prompt: string;
  options: { id: string; name: string }[];
  message: string | null;
  onPick: (id: string) => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{name}</Text>
      <Text style={styles.hero}>{prompt}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {options.map(option => (
        <Pressable key={option.id} style={styles.seat} onPress={() => onPick(option.id)}>
          <Text style={styles.seatName}>{option.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Spotlight({
  view,
  message,
  last,
  onPeek,
  onNext
}: {
  view: SecretPickPublicView;
  message: string | null;
  last: boolean;
  onPeek: (id: string) => void;
  onNext: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>SPOTLIGHT</Text>
      <Text style={styles.hero}>{view.prompt}</Text>
      {view.mutuals.length === 0 ? (
        <Text style={styles.body}>No mutual picks. Every choice stays hidden.</Text>
      ) : (
        view.mutuals.map(pair => (
          <Text key={`${pair.aName}-${pair.bName}`} style={styles.body}>{pair.aName} and {pair.bName} picked each other.</Text>
        ))
      )}
      {view.reveals.map(edge => (
        <Text key={`${edge.fromId}-${edge.toId}`} style={styles.logLine}>{edge.fromName} picked {edge.toName}</Text>
      ))}
      <Text style={styles.body}>{view.hiddenCount} hidden {view.hiddenCount === 1 ? 'pick' : 'picks'} left.</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {view.hiddenCount > 0 && view.seats.map(seat => (
        <Pressable key={seat.id} style={styles.secondary} onPress={() => onPeek(seat.id)}>
          <Text style={styles.secondaryText}>{seat.name} sips to peek</Text>
        </Pressable>
      ))}
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See recap' : 'Next prompt'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({ view, onAgain, onMenu }: { view: SecretPickPublicView; onAgain: () => void; onMenu: () => void }) {
  const ranked = [...view.seats].sort((a, b) => b.points - a.points || a.drinks - b.drinks);
  return (
    <View>
      <Text style={styles.kicker}>SECRET PICK</Text>
      <Text style={styles.hero}>{ranked[0]?.name} kept getting chosen back</Text>
      <View style={styles.card}>
        {ranked.map(seat => (
          <Text key={seat.id} style={styles.logLine}>{seat.name} · {seat.points} mutuals · {seat.drinks} peeks</Text>
        ))}
      </View>
      <Pressable style={styles.primary} onPress={onAgain}><Text style={styles.primaryText}>Play again</Text></Pressable>
      <Pressable style={styles.ghost} onPress={onMenu}><Text style={styles.ghostText}>Main menu</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', padding: theme.spacing.lg },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm },
  back: { color: '#FFFFFF', fontWeight: '700' },
  round: { color: secretPickPalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  kicker: { color: secretPickPalette.gold, fontWeight: '800', letterSpacing: 1, marginBottom: theme.spacing.sm },
  hero: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', lineHeight: 34, marginBottom: theme.spacing.md },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.md },
  message: { color: '#F9A8D4', fontWeight: '700', marginBottom: theme.spacing.md },
  seat: { backgroundColor: '#FFFFFF', borderRadius: theme.borderRadius.lg, paddingVertical: theme.spacing.md, paddingHorizontal: theme.spacing.lg, marginBottom: theme.spacing.sm },
  seatName: { color: secretPickPalette.ink, fontWeight: '800', fontSize: 18 },
  primary: { backgroundColor: '#FFFFFF', borderRadius: theme.borderRadius.md, paddingVertical: theme.spacing.md, alignItems: 'center', marginTop: theme.spacing.md },
  primaryText: { color: secretPickPalette.ink, fontWeight: '800', fontSize: 16 },
  secondary: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', borderRadius: theme.borderRadius.md, paddingVertical: theme.spacing.md, alignItems: 'center', marginTop: theme.spacing.sm },
  secondaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  ghost: { alignItems: 'center', paddingVertical: theme.spacing.md },
  ghostText: { color: 'rgba(255,255,255,0.75)', fontWeight: '700' },
  card: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: theme.borderRadius.lg, padding: theme.spacing.lg, marginBottom: theme.spacing.md },
  logLine: { color: 'rgba(255,255,255,0.85)', lineHeight: 22, marginBottom: theme.spacing.xs }
});
