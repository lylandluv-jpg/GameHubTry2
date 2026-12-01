import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  confirmHandoff,
  createGame,
  nextRound,
  pickRank,
  publicView,
  resetGame
} from './RankTheRoomEngine';
import { RankTheRoomConfig, RankTheRoomGameState, RankTheRoomPublicView } from './RankTheRoomTypes';
import { MAX_ROUNDS, MIN_ROUNDS } from './RankTheRoomUtils';
import { rankTheRoomPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): RankTheRoomConfig | null {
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

export default function RankTheRoomScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<RankTheRoomGameState | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start Rank the Room');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[rankTheRoomPalette.dark, rankTheRoomPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Rank the Room</Text>
          <Text style={styles.body}>{error ?? 'Loading...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: RankTheRoomGameState) => RankTheRoomGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[rankTheRoomPalette.dark, '#2A0918']} style={styles.fill}>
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
          {(view.phase === 'RANK_HANDOFF' || view.phase === 'RANK') && view.prompt && (
            <Rank
              view={view}
              message={message}
              onReady={() => act(confirmHandoff)}
              onPick={id => act(current => pickRank(current, id))}
            />
          )}
          {(view.phase === 'REVEAL' || view.phase === 'GAME_OVER') && view.slots && (
            <Reveal
              view={view}
              last={view.currentRound >= view.totalRounds}
              onNext={() => act(nextRound)}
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

function Rank({
  view,
  message,
  onReady,
  onPick
}: {
  view: RankTheRoomPublicView;
  message: string | null;
  onReady: () => void;
  onPick: (id: string) => void;
}) {
  if (view.phase === 'RANK_HANDOFF') {
    return (
      <View>
        <Text style={styles.kicker}>PASS THE PHONE TO</Text>
        <Text style={styles.hero}>{view.activePlayer?.name}</Text>
        <Text style={styles.body}>
          Rank everyone else for: {view.prompt}. Order {view.rankNumber} of {view.rankCount}.
        </Text>
        <Pressable style={styles.primary} onPress={onReady}>
          <Text style={styles.primaryText}>Ready to rank</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View>
      <Text style={styles.kicker}>{view.prompt}</Text>
      <Text style={styles.hero}>Pick {view.pickLabel}</Text>
      <Text style={styles.body}>{view.activePlayer?.name}, tap the best fit for this slot.</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {view.choices.map(choice => (
        <Pressable key={choice.id} style={styles.seat} onPress={() => onPick(choice.id)}>
          <Text style={styles.seatName}>{choice.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Reveal({
  view,
  last,
  onNext,
  onAgain,
  onMenu
}: {
  view: RankTheRoomPublicView;
  last: boolean;
  onNext: () => void;
  onAgain: () => void;
  onMenu: () => void;
}) {
  if (view.phase === 'GAME_OVER') {
    return (
      <View>
        <Text style={styles.kicker}>RANK THE ROOM</Text>
        <Text style={styles.hero}>Judgment map</Text>
        <View style={styles.card}>
          {view.log?.map(entry => (
            <Text key={entry.round} style={styles.logLine}>
              {entry.round}. {entry.prompt} — {entry.unanimousSpots} agreed, {entry.splitSpots} split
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
  return (
    <View>
      <Text style={styles.kicker}>WHERE THE ROOM AGREES</Text>
      <Text style={styles.hero}>{view.prompt}</Text>
      {view.slots?.map(slot => (
        <View key={slot.position} style={styles.card}>
          <Text style={[styles.slotTitle, slot.unanimous && styles.agree, slot.split && styles.split]}>
            {slot.label} — {slot.leaderName ?? '—'} ({slot.votes}/{slot.total})
          </Text>
          <Text style={styles.slotMeta}>
            {slot.unanimous ? 'The room matched.' : slot.split ? 'Split vote.' : 'Leaning this way.'}
          </Text>
          {slot.split && slot.runners.length > 1 && (
            <Text style={styles.logLine}>
              {slot.runners.map(runner => `${runner.name} ${runner.votes}`).join(' · ')}
            </Text>
          )}
        </View>
      ))}
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See recap' : 'Next prompt'}</Text>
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
  round: { color: rankTheRoomPalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  kicker: { color: rankTheRoomPalette.gold, fontWeight: '800', letterSpacing: 1, marginBottom: theme.spacing.sm },
  hero: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', lineHeight: 40, marginBottom: theme.spacing.md },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.lg },
  message: { color: rankTheRoomPalette.split, fontWeight: '700', marginBottom: theme.spacing.md },
  seat: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.sm
  },
  seatName: { color: rankTheRoomPalette.ink, fontWeight: '800', fontSize: 20 },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  primaryText: { color: rankTheRoomPalette.ink, fontWeight: '800', fontSize: 16 },
  ghost: { alignItems: 'center', paddingVertical: theme.spacing.md },
  ghostText: { color: 'rgba(255,255,255,0.75)', fontWeight: '700' },
  card: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  slotTitle: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  agree: { color: rankTheRoomPalette.agree },
  split: { color: rankTheRoomPalette.split },
  slotMeta: { color: 'rgba(255,255,255,0.75)', marginTop: theme.spacing.xs, marginBottom: theme.spacing.xs },
  logLine: { color: 'rgba(255,255,255,0.85)', lineHeight: 22 }
});