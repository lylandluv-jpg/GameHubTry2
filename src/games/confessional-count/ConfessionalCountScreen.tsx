import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  beginReveal,
  confirmHandoff,
  createGame,
  finishReveal,
  keepSecret,
  payToReveal,
  publicView,
  resetGame,
  submitAnswer
} from './ConfessionalCountEngine';
import { ConfessionalCountConfig, ConfessionalCountGameState, ConfessionalCountPublicView } from './ConfessionalCountTypes';
import { MAX_ROUNDS, MIN_ROUNDS } from './ConfessionalCountUtils';
import { confessionalCountPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): ConfessionalCountConfig | null {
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

export default function ConfessionalCountScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<ConfessionalCountGameState | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start Confessional Count');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[confessionalCountPalette.dark, confessionalCountPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Confessional Count</Text>
          <Text style={styles.body}>{error ?? 'Loading prompts...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: ConfessionalCountGameState) => ConfessionalCountGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[confessionalCountPalette.dark, '#2A0A14']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}>
            <Text style={styles.back}>Main menu</Text>
          </Pressable>
          <Text style={styles.round}>
            {view.phase === 'GAME_OVER' ? 'Recap' : `Prompt ${view.currentRound} / ${view.totalRounds}`}
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {(view.phase === 'ANSWER_HANDOFF' || view.phase === 'ANSWER') && view.question && (
            <Answer
              view={view}
              message={message}
              onReady={() => act(confirmHandoff)}
              onYes={() => act(current => submitAnswer(current, true))}
              onNo={() => act(current => submitAnswer(current, false))}
            />
          )}
          {view.phase === 'TALLY' && view.question && (
            <Tally
              view={view}
              last={view.currentRound >= view.totalRounds}
              onKeep={() => act(keepSecret)}
              onReveal={() => act(beginReveal)}
            />
          )}
          {view.phase === 'REVEAL_PENALTY' && view.question && (
            <RevealPenalty
              view={view}
              message={message}
              onPay={playerId => act(current => payToReveal(current, playerId))}
            />
          )}
          {view.phase === 'REVEAL' && view.question && view.revealedNames && (
            <NamesRevealed
              view={view}
              last={view.currentRound >= view.totalRounds}
              onNext={() => act(finishReveal)}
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

function Answer({
  view,
  message,
  onReady,
  onYes,
  onNo
}: {
  view: ConfessionalCountPublicView;
  message: string | null;
  onReady: () => void;
  onYes: () => void;
  onNo: () => void;
}) {
  if (view.phase === 'ANSWER_HANDOFF') {
    return (
      <View>
        <Text style={styles.kicker}>PASS THE PHONE TO</Text>
        <Text style={styles.hero}>{view.activePlayer?.name}</Text>
        <Text style={styles.body}>
          Everyone else looks away. Answer {view.answerNumber} of {view.answerCount} in private.
        </Text>
        <Pressable style={styles.primary} onPress={onReady}>
          <Text style={styles.primaryText}>Ready to answer</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, answer in private</Text>
      <Text style={styles.hero}>{view.question}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      <Pressable style={styles.primary} onPress={onYes}>
        <Text style={styles.primaryText}>Yes</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onNo}>
        <Text style={styles.secondaryText}>No</Text>
      </Pressable>
    </View>
  );
}

function Tally({
  view,
  last,
  onKeep,
  onReveal
}: {
  view: ConfessionalCountPublicView;
  last: boolean;
  onKeep: () => void;
  onReveal: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>THE TALLY</Text>
      <Text style={styles.hero}>{view.yesCount} of {view.answerCount} said yes</Text>
      <Text style={styles.body}>{view.question}</Text>
      <Text style={styles.note}>
        {view.noCount} said no. Names stay hidden unless someone pays {view.revealPenaltySips} sips to reveal.
      </Text>
      <Pressable style={styles.primary} onPress={onKeep}>
        <Text style={styles.primaryText}>{last ? 'Keep secret — see recap' : 'Keep secret — next prompt'}</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onReveal}>
        <Text style={styles.secondaryText}>Reveal names</Text>
      </Pressable>
    </View>
  );
}

function RevealPenalty({
  view,
  message,
  onPay
}: {
  view: ConfessionalCountPublicView;
  message: string | null;
  onPay: (playerId: string) => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>PAY TO REVEAL</Text>
      <Text style={styles.hero}>{view.revealPenaltySips} sips</Text>
      <Text style={styles.body}>
        Tap whoever drinks to reveal who said yes on: {view.question}
      </Text>
      {message && <Text style={styles.message}>{message}</Text>}
      <View style={styles.seatList}>
        {view.seats.map(seat => (
          <Pressable key={seat.id} style={styles.seat} onPress={() => onPay(seat.id)}>
            <Text style={styles.seatName}>{seat.name}</Text>
            <Text style={styles.seatHint}>I will drink to reveal</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function NamesRevealed({
  view,
  last,
  onNext
}: {
  view: ConfessionalCountPublicView;
  last: boolean;
  onNext: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>NAMES REVEALED</Text>
      <Text style={styles.hero}>{view.payerName} paid</Text>
      <Text style={styles.body}>{view.question}</Text>
      <View style={styles.card}>
        {view.revealedNames?.map(row => (
          <Text key={row.name} style={styles.logLine}>
            {row.name} — {row.yes ? 'Yes' : 'No'}
          </Text>
        ))}
      </View>
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See recap' : 'Next prompt'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: ConfessionalCountPublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>CONFESSIONAL COUNT</Text>
      <Text style={styles.hero}>Tonight&apos;s tally</Text>
      <View style={styles.card}>
        {view.log?.map(entry => (
          <Text key={`${entry.round}-${entry.question}`} style={styles.logLine}>
            {entry.round}. {entry.yesCount} yes — {entry.revealed ? `revealed by ${entry.payerName}` : 'kept secret'}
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
  round: { color: confessionalCountPalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  kicker: { color: confessionalCountPalette.gold, fontWeight: '800', letterSpacing: 1, marginBottom: theme.spacing.sm },
  hero: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', lineHeight: 40, marginBottom: theme.spacing.md },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.lg },
  note: { color: 'rgba(255,255,255,0.75)', marginBottom: theme.spacing.lg, lineHeight: 22 },
  message: { color: confessionalCountPalette.yes, fontWeight: '700', marginBottom: theme.spacing.md },
  seatList: { gap: theme.spacing.sm },
  seat: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg
  },
  seatName: { color: confessionalCountPalette.ink, fontWeight: '800', fontSize: 20 },
  seatHint: { color: 'rgba(42,10,20,0.65)', marginTop: 2, fontWeight: '600' },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  primaryText: { color: confessionalCountPalette.ink, fontWeight: '800', fontSize: 16 },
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
  logLine: { color: 'rgba(255,255,255,0.85)', marginBottom: theme.spacing.xs, lineHeight: 22 }
});