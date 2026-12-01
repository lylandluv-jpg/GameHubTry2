import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  advance,
  confirmHandoff,
  createGame,
  deliverTo,
  optOut,
  publicView,
  resetGame
} from './FlirtOrFaultEngine';
import { FlirtOrFaultConfig, FlirtOrFaultGameState, FlirtOrFaultPublicView } from './FlirtOrFaultTypes';
import { MAX_ROUNDS, MIN_ROUNDS } from './FlirtOrFaultUtils';
import { flirtOrFaultPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): FlirtOrFaultConfig | null {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const rounds = Number(readParam(params.rounds));
    if (!Array.isArray(players)) {
      return null;
    }
    if (!Number.isInteger(rounds) || rounds < MIN_ROUNDS || rounds > MAX_ROUNDS) {
      return null;
    }
    return { players, totalRounds: rounds };
  } catch {
    return null;
  }
}

export default function FlirtOrFaultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<FlirtOrFaultGameState | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start Flirt or Fault');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[flirtOrFaultPalette.dark, flirtOrFaultPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Flirt or Fault</Text>
          <Text style={styles.body}>{error ?? 'Loading...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: FlirtOrFaultGameState) => FlirtOrFaultGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  const targets = view.seats.filter(seat => seat.name !== view.performerName);

  return (
    <LinearGradient colors={[flirtOrFaultPalette.dark, '#2A091C']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}>
            <Text style={styles.back}>Main menu</Text>
          </Pressable>
          <Text style={styles.round}>
            {view.phase === 'GAME_OVER' ? 'Recap' : `Round ${view.currentRound} / ${view.totalRounds}`}
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {view.phase === 'PERFORMER_HANDOFF' && (
            <Handoff name={view.performerName} onReady={() => act(confirmHandoff)} />
          )}
          {view.phase === 'DELIVER' && view.line && (
            <Deliver
              performer={view.performerName}
              line={view.line}
              sips={view.optOutSips ?? 1}
              targets={targets}
              message={message}
              onDeliver={id => act(current => deliverTo(current, id))}
              onOptOut={() => act(optOut)}
            />
          )}
          {view.phase === 'RESULT' && (
            <Result
              view={view}
              last={view.currentRound >= view.totalRounds}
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

function Handoff({ name, onReady }: { name: string; onReady: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>PASS THE PHONE TO</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>Your line is coming up. Deliver it or drink — your call.</Text>
      <Pressable style={styles.primary} onPress={onReady}>
        <Text style={styles.primaryText}>Show my line</Text>
      </Pressable>
    </View>
  );
}

function Deliver({
  performer,
  line,
  sips,
  targets,
  message,
  onDeliver,
  onOptOut
}: {
  performer: string;
  line: string;
  sips: number;
  targets: { id: string; name: string }[];
  message: string | null;
  onDeliver: (id: string) => void;
  onOptOut: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{performer}, deliver this</Text>
      <Text style={styles.hero}>{line}</Text>
      <Text style={styles.body}>Pick who hears it in person, or take {sips === 1 ? 'a sip' : `${sips} sips`}.</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {targets.map(target => (
        <Pressable key={target.id} style={styles.seat} onPress={() => onDeliver(target.id)}>
          <Text style={styles.seatName}>Say it to {target.name}</Text>
        </Pressable>
      ))}
      <Pressable style={styles.secondary} onPress={onOptOut}>
        <Text style={styles.secondaryText}>I will drink instead</Text>
      </Pressable>
    </View>
  );
}

function Result({
  view,
  last,
  onNext
}: {
  view: FlirtOrFaultPublicView;
  last: boolean;
  onNext: () => void;
}) {
  const headline = view.drank
    ? `${view.performerName} took the sip`
    : `${view.performerName} delivered it to ${view.targetName}`;
  return (
    <View>
      <Text style={styles.kicker}>ROUND DONE</Text>
      <Text style={styles.hero}>{headline}</Text>
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See recap' : 'Next performer'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: FlirtOrFaultPublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>FLIRT OR FAULT</Text>
      <Text style={styles.hero}>Tonight&apos;s lines</Text>
      <View style={styles.card}>
        {view.log?.map(entry => (
          <Text key={entry.round} style={styles.logLine}>
            {entry.round}. {entry.performerName} — {entry.drank ? `drank ${entry.sips}` : `to ${entry.targetName}`}
          </Text>
        ))}
      </View>
      <Pressable style={styles.primary} onPress={onAgain}>
        <Text style={styles.primaryText}>Play again</Text>
      </Pressable>
      <Pressable style={styles.ghost} onPress={onMenu}>
        <Text style={styles.ghostText}>Main menu</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', padding: theme.spacing.lg },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm
  },
  back: { color: '#FFFFFF', fontWeight: '700' },
  round: { color: flirtOrFaultPalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  kicker: { color: flirtOrFaultPalette.gold, fontWeight: '800', letterSpacing: 1, marginBottom: theme.spacing.sm },
  hero: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', lineHeight: 34, marginBottom: theme.spacing.md },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.lg },
  message: { color: '#FB7185', fontWeight: '700', marginBottom: theme.spacing.md },
  seat: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.sm
  },
  seatName: { color: flirtOrFaultPalette.ink, fontWeight: '800', fontSize: 18 },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  primaryText: { color: flirtOrFaultPalette.ink, fontWeight: '800', fontSize: 16 },
  secondary: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  secondaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  ghost: { alignItems: 'center', paddingVertical: theme.spacing.md },
  ghostText: { color: 'rgba(255,255,255,0.75)', fontWeight: '700' },
  card: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  logLine: { color: 'rgba(255,255,255,0.85)', lineHeight: 22, marginBottom: theme.spacing.xs }
});