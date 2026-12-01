import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  advance,
  castVote,
  createGame,
  finishTimer,
  publicView,
  resetGame,
  startTimer
} from './SevenSecondEngine';
import { SevenSecondConfig, SevenSecondGameState, SevenSecondPublicView } from './SevenSecondTypes';
import { MAX_ROUNDS, MIN_ROUNDS, TENSION_SECONDS } from './SevenSecondUtils';
import { sevenSecondPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): SevenSecondConfig | null {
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

export default function SevenSecondScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<SevenSecondGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [left, setLeft] = useState(TENSION_SECONDS);
  const [voterReady, setVoterReady] = useState(false);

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
      setError(caught instanceof Error ? caught.message : 'Could not start Seven-Second Tension');
    }
  }, [config]);

  useEffect(() => {
    if (!state || state.phase !== 'TIMER') {
      return;
    }
    setLeft(TENSION_SECONDS);
    let remaining = TENSION_SECONDS;
    const id = setInterval(() => {
      remaining -= 1;
      setLeft(remaining);
      if (remaining <= 0) {
        clearInterval(id);
        setState(current => (current && current.phase === 'TIMER' ? finishTimer(current) : current));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [state?.phase, state?.currentRound]);

  useEffect(() => {
    setVoterReady(false);
  }, [state?.voterIndex, state?.currentRound]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[sevenSecondPalette.dark, sevenSecondPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Seven-Second Tension</Text>
          <Text style={styles.body}>{error ?? 'Loading...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: SevenSecondGameState) => SevenSecondGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[sevenSecondPalette.dark, '#3F0A1A']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}><Text style={styles.back}>Main menu</Text></Pressable>
          <Text style={styles.round}>{view.phase === 'GAME_OVER' ? 'Recap' : `Round ${view.currentRound} / ${view.totalRounds}`}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {view.phase === 'BRIEF' && view.pairNames && view.challenge && (
            <Brief pair={view.pairNames} challenge={view.challenge} onStart={() => act(startTimer)} />
          )}
          {view.phase === 'TIMER' && view.pairNames && view.challenge && (
            <Timer
              pair={view.pairNames}
              challenge={view.challenge}
              left={left}
              onDone={() => act(finishTimer)}
            />
          )}
          {view.phase === 'VOTE' && view.voterName && (
            <Vote
              voter={view.voterName}
              challenge={view.challenge ?? ''}
              ready={voterReady}
              message={message}
              onReady={() => setVoterReady(true)}
              onVote={verdict => act(current => castVote(current, state.voterIds[state.voterIndex], verdict))}
            />
          )}
          {view.phase === 'RESULT' && (
            <Result view={view} last={view.currentRound >= view.totalRounds} onNext={() => act(advance)} />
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

function Brief({ pair, challenge, onStart }: { pair: [string, string]; challenge: string; onStart: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>THE PAIR</Text>
      <Text style={styles.hero}>{pair[0]} and {pair[1]}</Text>
      <Text style={styles.body}>{challenge}</Text>
      <Text style={styles.body}>Seven seconds. The room judges when the clock hits zero.</Text>
      <Pressable style={styles.primary} onPress={onStart}><Text style={styles.primaryText}>Start the seven</Text></Pressable>
    </View>
  );
}

function Timer({
  pair,
  challenge,
  left,
  onDone
}: {
  pair: [string, string];
  challenge: string;
  left: number;
  onDone: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{pair[0]} + {pair[1]}</Text>
      <Text style={styles.count}>{Math.max(left, 0)}</Text>
      <Text style={styles.hero}>{challenge}</Text>
      <Pressable style={styles.secondary} onPress={onDone}><Text style={styles.secondaryText}>They broke. Vote now</Text></Pressable>
    </View>
  );
}

function Vote({
  voter,
  challenge,
  ready,
  message,
  onReady,
  onVote
}: {
  voter: string;
  challenge: string;
  ready: boolean;
  message: string | null;
  onReady: () => void;
  onVote: (verdict: 'pass' | 'fail') => void;
}) {
  if (!ready) {
    return (
      <View>
        <Text style={styles.kicker}>PASS THE PHONE TO</Text>
        <Text style={styles.hero}>{voter}</Text>
        <Text style={styles.body}>Your vote stays on this screen until you lock it.</Text>
        <Pressable style={styles.primary} onPress={onReady}><Text style={styles.primaryText}>I&apos;m {voter}</Text></Pressable>
      </View>
    );
  }
  return (
    <View>
      <Text style={styles.kicker}>{voter}, your call</Text>
      <Text style={styles.body}>{challenge}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      <Pressable style={styles.seat} onPress={() => onVote('pass')}><Text style={styles.seatName}>Pass</Text></Pressable>
      <Pressable style={styles.seat} onPress={() => onVote('fail')}><Text style={styles.seatName}>Fail</Text></Pressable>
    </View>
  );
}

function Result({ view, last, onNext }: { view: SevenSecondPublicView; last: boolean; onNext: () => void }) {
  const headline = view.passed ? 'The room passed them' : 'The room failed them';
  const detail = view.passed
    ? `${view.pairNames?.[0]} and ${view.pairNames?.[1]} each take a point.`
    : `${view.pairNames?.[0]} and ${view.pairNames?.[1]} each take a sip.`;
  return (
    <View>
      <Text style={styles.kicker}>{view.passVotes} PASS · {view.failVotes} FAIL</Text>
      <Text style={styles.hero}>{headline}</Text>
      <Text style={styles.body}>{detail}</Text>
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See recap' : 'Next pair'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({ view, onAgain, onMenu }: { view: SevenSecondPublicView; onAgain: () => void; onMenu: () => void }) {
  const ranked = [...view.seats].sort((a, b) => b.points - a.points || a.drinks - b.drinks);
  return (
    <View>
      <Text style={styles.kicker}>SEVEN-SECOND TENSION</Text>
      <Text style={styles.hero}>{ranked[0]?.name} held it together</Text>
      <View style={styles.card}>
        {ranked.map(seat => (
          <Text key={seat.id} style={styles.logLine}>{seat.name} · {seat.points} pts · {seat.drinks} sips</Text>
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
  round: { color: sevenSecondPalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  kicker: { color: sevenSecondPalette.gold, fontWeight: '800', letterSpacing: 1, marginBottom: theme.spacing.sm },
  count: { color: '#FFFFFF', fontSize: 88, fontWeight: '800', lineHeight: 96 },
  hero: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', lineHeight: 34, marginBottom: theme.spacing.md },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.lg },
  message: { color: '#FB7185', fontWeight: '700', marginBottom: theme.spacing.md },
  seat: { backgroundColor: '#FFFFFF', borderRadius: theme.borderRadius.lg, paddingVertical: theme.spacing.md, paddingHorizontal: theme.spacing.lg, marginBottom: theme.spacing.sm },
  seatName: { color: sevenSecondPalette.ink, fontWeight: '800', fontSize: 18 },
  primary: { backgroundColor: '#FFFFFF', borderRadius: theme.borderRadius.md, paddingVertical: theme.spacing.md, alignItems: 'center', marginTop: theme.spacing.sm },
  primaryText: { color: sevenSecondPalette.ink, fontWeight: '800', fontSize: 16 },
  secondary: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', borderRadius: theme.borderRadius.md, paddingVertical: theme.spacing.md, alignItems: 'center', marginTop: theme.spacing.sm },
  secondaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  ghost: { alignItems: 'center', paddingVertical: theme.spacing.md },
  ghostText: { color: 'rgba(255,255,255,0.75)', fontWeight: '700' },
  card: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: theme.borderRadius.lg, padding: theme.spacing.lg, marginBottom: theme.spacing.md },
  logLine: { color: 'rgba(255,255,255,0.85)', lineHeight: 22, marginBottom: theme.spacing.xs }
});
