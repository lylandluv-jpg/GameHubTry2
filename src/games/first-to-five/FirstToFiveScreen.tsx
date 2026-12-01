import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  accept,
  advance,
  buzz,
  createGame,
  publicView,
  reject,
  resetGame,
  skipTopic
} from './FirstToFiveEngine';
import { FirstToFiveConfig, FirstToFiveGameState, FirstToFivePublicView } from './FirstToFiveTypes';
import { MAX_ROUNDS, MIN_ROUNDS } from './FirstToFiveUtils';
import { firstToFivePalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): FirstToFiveConfig | null {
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

export default function FirstToFiveScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<FirstToFiveGameState | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start First to Five');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[firstToFivePalette.dark, firstToFivePalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>First to Five</Text>
          <Text style={styles.body}>{error ?? 'Shuffling topics...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: FirstToFiveGameState) => FirstToFiveGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[firstToFivePalette.dark, '#2A1006']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}>
            <Text style={styles.back}>Main menu</Text>
          </Pressable>
          <Text style={styles.round}>
            {view.phase === 'GAME_OVER' ? 'Final' : `Round ${view.currentRound} / ${view.totalRounds}`}
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <ScoreStrip view={view} />
          {view.phase === 'RACE' && view.topic && (
            <Race
              view={view}
              message={message}
              onBuzz={playerId => act(current => buzz(current, playerId))}
              onSkip={() => act(skipTopic)}
            />
          )}
          {view.phase === 'CONFIRM' && view.topic && view.claimantName && (
            <Confirm
              topic={view.topic}
              name={view.claimantName}
              target={view.target}
              onAccept={() => act(accept)}
              onReject={() => act(reject)}
            />
          )}
          {view.phase === 'ROUND_RESULT' && (
            <RoundResult view={view} onNext={() => act(advance)} />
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

function ScoreStrip({ view }: { view: FirstToFivePublicView }) {
  return (
    <View style={styles.strip}>
      {view.standings.map(row => (
        <View key={row.name} style={styles.stripItem}>
          <Text style={styles.stripScore}>{row.score}</Text>
          <Text style={styles.stripName} numberOfLines={1}>{row.name}</Text>
        </View>
      ))}
    </View>
  );
}

function Race({
  view,
  message,
  onBuzz,
  onSkip
}: {
  view: FirstToFivePublicView;
  message: string | null;
  onBuzz: (playerId: string) => void;
  onSkip: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>NAME {view.target}</Text>
      <Text style={styles.hero}>{view.topic}</Text>
      <Text style={styles.body}>
        Say them out loud. The first player to finish taps their name.
      </Text>
      {message && <Text style={styles.message}>{message}</Text>}
      <View style={styles.buzzerList}>
        {view.buzzers.map(buzzer => (
          <Pressable
            key={buzzer.id}
            style={[styles.buzzer, buzzer.locked && styles.buzzerLocked]}
            disabled={buzzer.locked}
            onPress={() => onBuzz(buzzer.id)}
          >
            <Text style={[styles.buzzerName, buzzer.locked && styles.buzzerNameLocked]}>{buzzer.name}</Text>
            <Text style={[styles.buzzerHint, buzzer.locked && styles.buzzerHintLocked]}>
              {buzzer.locked ? 'Out this round' : 'I have five'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Pressable style={styles.ghost} onPress={onSkip}>
        <Text style={styles.ghostText}>Skip this topic</Text>
      </Pressable>
    </View>
  );
}

function Confirm({
  topic,
  name,
  target,
  onAccept,
  onReject
}: {
  topic: string;
  name: string;
  target: number;
  onAccept: () => void;
  onReject: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>CHECK THE LIST</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>
        Did {name} name {target} {topic}? The rest of the room decides.
      </Text>
      <Pressable style={styles.primary} onPress={onAccept}>
        <Text style={styles.primaryText}>Yes — give the point</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onReject}>
        <Text style={styles.secondaryText}>Not yet</Text>
      </Pressable>
    </View>
  );
}

function RoundResult({ view, onNext }: { view: FirstToFivePublicView; onNext: () => void }) {
  const last = view.currentRound >= view.totalRounds;
  const headline = view.outcome === 'scored' && view.scorerName
    ? `${view.scorerName} scores`
    : view.outcome === 'skipped'
      ? 'Topic skipped'
      : 'Nobody scores';
  const detail = view.outcome === 'scored'
    ? `${view.scorerName} named five ${view.topic}.`
    : view.outcome === 'skipped'
      ? `The room passed on ${view.topic}.`
      : `Nobody landed five ${view.topic}.`;

  return (
    <View>
      <Text style={styles.kicker}>{view.topic}</Text>
      <Text style={styles.hero}>{headline}</Text>
      <Text style={styles.body}>{detail}</Text>
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See results' : 'Next topic'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: FirstToFivePublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const headline = view.winners.length === 0
    ? 'No points on the board'
    : view.winners.length === 1
      ? `${view.winners[0]} wins`
      : `${view.winners.join(' and ')} tie`;

  return (
    <View>
      <Text style={styles.kicker}>FIRST TO FIVE</Text>
      <Text style={styles.hero}>{headline}</Text>
      <View style={styles.card}>
        {view.standings.map((row, index) => (
          <View key={row.name} style={styles.standingRow}>
            <Text style={styles.standingPlace}>{index + 1}</Text>
            <Text style={styles.standingName}>{row.name}</Text>
            <Text style={styles.standingScore}>{row.score}</Text>
          </View>
        ))}
      </View>
      {view.log && view.log.length > 0 && (
        <View style={styles.card}>
          {view.log.map(entry => (
            <Text key={`${entry.round}-${entry.topic}`} style={styles.logLine}>
              {entry.round}. {entry.topic} — {entry.scorerName ?? (entry.outcome === 'skipped' ? 'skipped' : 'no score')}
            </Text>
          ))}
        </View>
      )}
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
  round: { color: firstToFivePalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  kicker: { color: firstToFivePalette.gold, fontWeight: '800', letterSpacing: 1, marginBottom: theme.spacing.sm },
  hero: { color: '#FFFFFF', fontSize: 36, fontWeight: '800', lineHeight: 42, marginBottom: theme.spacing.md },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.lg },
  message: { color: firstToFivePalette.miss, fontWeight: '700', marginBottom: theme.spacing.md },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
  stripItem: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    minWidth: 72
  },
  stripScore: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  stripName: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
  buzzerList: { gap: theme.spacing.sm },
  buzzer: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg
  },
  buzzerLocked: { backgroundColor: 'rgba(255,255,255,0.12)' },
  buzzerName: { color: firstToFivePalette.ink, fontWeight: '800', fontSize: 20 },
  buzzerNameLocked: { color: 'rgba(255,255,255,0.55)' },
  buzzerHint: { color: 'rgba(42,18,8,0.65)', marginTop: 2, fontWeight: '600' },
  buzzerHintLocked: { color: 'rgba(255,255,255,0.45)' },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  primaryText: { color: firstToFivePalette.ink, fontWeight: '800', fontSize: 16 },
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
  standingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.sm },
  standingPlace: { color: firstToFivePalette.gold, fontWeight: '800', width: 24 },
  standingName: { color: '#FFFFFF', flex: 1, fontWeight: '700' },
  standingScore: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  logLine: { color: 'rgba(255,255,255,0.8)', marginBottom: theme.spacing.xs, lineHeight: 20 }
});
