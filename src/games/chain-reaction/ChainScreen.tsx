import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  advance,
  createGame,
  publicView,
  resetGame,
  stall,
  submitWord
} from './ChainEngine';
import { ChainConfig, ChainGameState, ChainPublicView } from './ChainTypes';
import { MAX_ROUNDS, MIN_ROUNDS, TURN_LIMIT_MS } from './ChainUtils';
import { chainPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): ChainConfig | null {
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

function useTurnClock(active: boolean, turnKey: string, onExpire: () => void): number {
  const [leftMs, setLeftMs] = useState(TURN_LIMIT_MS);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const started = Date.now();
    setLeftMs(TURN_LIMIT_MS);
    const tick = setInterval(() => {
      setLeftMs(Math.max(0, TURN_LIMIT_MS - (Date.now() - started)));
    }, 50);
    const done = setTimeout(() => {
      setLeftMs(0);
      onExpireRef.current();
    }, TURN_LIMIT_MS);
    return () => {
      clearInterval(tick);
      clearTimeout(done);
    };
  }, [active, turnKey]);

  return leftMs;
}

export default function ChainScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<ChainGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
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
      setError(caught instanceof Error ? caught.message : 'Could not start Chain Reaction.');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  const view = state ? publicView(state) : null;
  const turnKey = view?.phase === 'TURN'
    ? `${view.currentRound}:${view.activePlayerId}:${view.chain.length}`
    : 'idle';

  useEffect(() => {
    setDraft('');
    setMessage(null);
  }, [turnKey]);

  const expire = () => {
    setState(current => {
      if (!current || current.phase !== 'TURN') {
        return current;
      }
      return stall(current, current.players[current.activeIndex].id);
    });
  };

  const remainingMs = useTurnClock(view?.phase === 'TURN', turnKey, expire);

  if (error || !state || !view) {
    return (
      <LinearGradient colors={[chainPalette.dark, chainPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Chain Reaction</Text>
          <Text style={styles.body}>{error ?? 'Drawing a word...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const act = (update: (current: ChainGameState) => ChainGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  const lockIn = () => {
    if (!view.activePlayerId || view.phase !== 'TURN') {
      return;
    }
    act(current => submitWord(current, view.activePlayerId as string, draft));
  };

  return (
    <LinearGradient colors={[chainPalette.dark, '#1A0B33']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.topBar}>
            <Pressable onPress={() => setExitOpen(true)}>
              <Text style={styles.back}>Main menu</Text>
            </Pressable>
            <Text style={styles.round}>
              {view.phase === 'GAME_OVER' ? 'Final' : `Round ${view.currentRound} / ${view.totalRounds}`}
            </Text>
          </View>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <ScoreStrip view={view} />
            {view.phase === 'TURN' && view.activePlayerName && view.lastWord && (
              <Turn
                view={view}
                draft={draft}
                message={message}
                remainingMs={remainingMs}
                onChange={setDraft}
                onLock={lockIn}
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
        </KeyboardAvoidingView>
        <ExitModal visible={exitOpen} onCancel={() => setExitOpen(false)} onConfirm={leave} />
      </SafeAreaView>
    </LinearGradient>
  );
}

function ScoreStrip({ view }: { view: ChainPublicView }) {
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

function Turn({
  view,
  draft,
  message,
  remainingMs,
  onChange,
  onLock
}: {
  view: ChainPublicView;
  draft: string;
  message: string | null;
  remainingMs: number;
  onChange: (value: string) => void;
  onLock: () => void;
}) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const urgent = remainingMs <= 1000;
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayerName}'S TURN</Text>
      <View style={styles.clockRow}>
        <Text style={styles.hero}>{view.lastWord}</Text>
        <View style={[styles.clock, urgent && styles.clockUrgent]}>
          <Text style={[styles.clockNumber, urgent && styles.clockNumberUrgent]}>{seconds}</Text>
        </View>
      </View>
      <View style={styles.track}>
        <View style={[styles.trackFill, { width: `${Math.max(0, remainingMs / TURN_LIMIT_MS) * 100}%` }, urgent && styles.trackUrgent]} />
      </View>
      <Text style={styles.body}>
        Say a word that connects. A repeat or a stall loses the round.
      </Text>
      <View style={styles.chain}>
        {view.chain.map((link, index) => (
          <View key={`${link.word}-${index}`} style={styles.chip}>
            <Text style={styles.chipWord}>{link.word}</Text>
            <Text style={styles.chipName}>{link.playerName ?? 'Start'}</Text>
          </View>
        ))}
      </View>
      {message && <Text style={styles.message}>{message}</Text>}
      <TextInput
        value={draft}
        onChangeText={onChange}
        placeholder="A related word"
        placeholderTextColor="rgba(255,255,255,0.45)"
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={onLock}
        returnKeyType="done"
      />
      <Pressable style={styles.primary} onPress={onLock}>
        <Text style={styles.primaryText}>Lock it in</Text>
      </Pressable>
    </View>
  );
}

function RoundResult({ view, onNext }: { view: ChainPublicView; onNext: () => void }) {
  const last = view.currentRound >= view.totalRounds;
  const headline = view.outcome === 'repeat'
    ? `${view.loserName} repeated`
    : `${view.loserName} stalled`;
  const detail = view.outcome === 'repeat'
    ? `${view.failedWord} was already in the chain. Everyone else scores.`
    : `${view.loserName} let the three seconds run out. Everyone else scores.`;

  return (
    <View>
      <Text style={styles.kicker}>{view.starter}</Text>
      <Text style={styles.hero}>{headline}</Text>
      <Text style={styles.body}>{detail}</Text>
      <View style={styles.chain}>
        {view.chain.map((link, index) => (
          <View key={`${link.word}-${index}`} style={styles.chip}>
            <Text style={styles.chipWord}>{link.word}</Text>
            <Text style={styles.chipName}>{link.playerName ?? 'Start'}</Text>
          </View>
        ))}
      </View>
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See results' : 'Next word'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: ChainPublicView;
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
      <Text style={styles.kicker}>CHAIN REACTION</Text>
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
            <Text key={`${entry.round}-${entry.starter}`} style={styles.logLine}>
              {entry.round}. {entry.starter} — {entry.loserName} {entry.outcome === 'repeat' ? 'repeated' : 'stalled'}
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
  round: { color: chainPalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  kicker: { color: chainPalette.gold, fontWeight: '800', letterSpacing: 1, marginBottom: theme.spacing.sm },
  clockRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md },
  hero: { color: '#FFFFFF', fontSize: 40, fontWeight: '800', lineHeight: 46, marginBottom: theme.spacing.md, flex: 1 },
  clock: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: chainPalette.gold,
    alignItems: 'center',
    justifyContent: 'center'
  },
  clockUrgent: { borderColor: chainPalette.miss },
  clockNumber: { color: chainPalette.gold, fontSize: 28, fontWeight: '800' },
  clockNumberUrgent: { color: chainPalette.miss },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginBottom: theme.spacing.md,
    overflow: 'hidden'
  },
  trackFill: { height: 6, backgroundColor: chainPalette.gold },
  trackUrgent: { backgroundColor: chainPalette.miss },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.lg },
  message: { color: chainPalette.miss, fontWeight: '700', marginBottom: theme.spacing.md },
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
  chain: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
  chip: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm
  },
  chipWord: { color: '#FFFFFF', fontWeight: '800' },
  chipName: { color: 'rgba(255,255,255,0.6)', fontSize: 12 },
  input: {
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: 18
  },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  primaryText: { color: chainPalette.ink, fontWeight: '800', fontSize: 16 },
  ghost: { alignItems: 'center', paddingVertical: theme.spacing.md },
  ghostText: { color: 'rgba(255,255,255,0.75)', fontWeight: '700' },
  card: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  standingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.sm },
  standingPlace: { color: chainPalette.gold, fontWeight: '800', width: 24 },
  standingName: { color: '#FFFFFF', flex: 1, fontWeight: '700' },
  standingScore: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  logLine: { color: 'rgba(255,255,255,0.8)', marginBottom: theme.spacing.xs, lineHeight: 20 }
});
