import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  createGame,
  passPenalty,
  pointAt,
  publicView,
  resetGame,
  takePenalty,
  undoPoint
} from './MostLikelyToDrinkEngine';
import {
  MostLikelyToDrinkConfig,
  MostLikelyToDrinkGameState,
  MostLikelyToDrinkPublicView
} from './MostLikelyToDrinkTypes';
import { MAX_ROUNDS, MIN_ROUNDS } from './MostLikelyToDrinkUtils';
import { mostLikelyToDrinkPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): MostLikelyToDrinkConfig | null {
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

export default function MostLikelyToDrinkScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<MostLikelyToDrinkGameState | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start Most Likely to Drink');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[mostLikelyToDrinkPalette.dark, mostLikelyToDrinkPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Most Likely to Drink</Text>
          <Text style={styles.body}>{error ?? 'Shuffling situations...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: MostLikelyToDrinkGameState) => MostLikelyToDrinkGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[mostLikelyToDrinkPalette.dark, '#2A0A14']} style={styles.fill}>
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
          <DrinkStrip view={view} />
          {view.phase === 'POINT' && view.prompt && (
            <Point
              view={view}
              message={message}
              onPoint={playerId => act(current => pointAt(current, playerId))}
            />
          )}
          {view.phase === 'PENALTY' && view.chosenName && view.penaltyLabel && (
            <Penalty
              name={view.chosenName}
              prompt={view.prompt ?? ''}
              penalty={view.penaltyLabel}
              last={view.currentRound >= view.totalRounds}
              onTake={() => act(takePenalty)}
              onUndo={() => act(undoPoint)}
              onPass={() => act(passPenalty)}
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

function DrinkStrip({ view }: { view: MostLikelyToDrinkPublicView }) {
  return (
    <View style={styles.strip}>
      {view.tally.map(seat => (
        <View key={seat.id} style={styles.stripItem}>
          <Text style={styles.stripScore}>{seat.drinks}</Text>
          <Text style={styles.stripName} numberOfLines={1}>{seat.name}</Text>
        </View>
      ))}
    </View>
  );
}

function Point({
  view,
  message,
  onPoint
}: {
  view: MostLikelyToDrinkPublicView;
  message: string | null;
  onPoint: (playerId: string) => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>MOST LIKELY TO</Text>
      <Text style={styles.hero}>{view.prompt}</Text>
      <Text style={styles.body}>
        Count to three and point. Then tap the player the room chose. The penalty is {view.penaltyLabel}.
      </Text>
      {message && <Text style={styles.message}>{message}</Text>}
      <View style={styles.seatList}>
        {view.seats.map(seat => (
          <Pressable key={seat.id} style={styles.seat} onPress={() => onPoint(seat.id)}>
            <Text style={styles.seatName}>{seat.name}</Text>
            <Text style={styles.seatHint}>The room pointed here</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Penalty({
  name,
  prompt,
  penalty,
  last,
  onTake,
  onUndo,
  onPass
}: {
  name: string;
  prompt: string;
  penalty: string;
  last: boolean;
  onTake: () => void;
  onUndo: () => void;
  onPass: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>TAKES THE PENALTY</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>
        Most likely to {prompt}. {name} drinks {penalty}.
      </Text>
      <Pressable style={styles.primary} onPress={onTake}>
        <Text style={styles.primaryText}>{last ? 'They drank — see the recap' : 'They drank — next prompt'}</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onUndo}>
        <Text style={styles.secondaryText}>Wrong person</Text>
      </Pressable>
      <Pressable style={styles.ghost} onPress={onPass}>
        <Text style={styles.ghostText}>They pass</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: MostLikelyToDrinkPublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const headline = view.spotlight.length === 0
    ? 'Nobody took a penalty'
    : view.spotlight.length === 1
      ? `The room kept pointing at ${view.spotlight[0]}`
      : `The room kept pointing at ${view.spotlight.join(' and ')}`;

  return (
    <View>
      <Text style={styles.kicker}>MOST LIKELY TO DRINK</Text>
      <Text style={styles.hero}>{headline}</Text>
      <Text style={styles.body}>Sips taken tonight. This is a penalty recap, not a score.</Text>
      <View style={styles.card}>
        {view.tally.map(seat => (
          <View key={seat.id} style={styles.standingRow}>
            <Text style={styles.standingName}>{seat.name}</Text>
            <Text style={styles.standingScore}>{seat.drinks} {seat.drinks === 1 ? 'sip' : 'sips'}</Text>
          </View>
        ))}
      </View>
      {view.log && view.log.length > 0 && (
        <View style={styles.card}>
          {view.log.map(entry => (
            <Text key={`${entry.round}-${entry.prompt}`} style={styles.logLine}>
              {entry.round}. {entry.playerName} — {entry.prompt} — {entry.taken ? `${entry.sips} ${entry.sips === 1 ? 'sip' : 'sips'}` : 'passed'}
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
  round: { color: mostLikelyToDrinkPalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  kicker: { color: mostLikelyToDrinkPalette.gold, fontWeight: '800', letterSpacing: 1, marginBottom: theme.spacing.sm },
  hero: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', lineHeight: 40, marginBottom: theme.spacing.md },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.lg },
  message: { color: '#FB7185', fontWeight: '700', marginBottom: theme.spacing.md },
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
  seatList: { gap: theme.spacing.sm },
  seat: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg
  },
  seatName: { color: mostLikelyToDrinkPalette.ink, fontWeight: '800', fontSize: 20 },
  seatHint: { color: 'rgba(42,10,20,0.65)', marginTop: 2, fontWeight: '600' },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  primaryText: { color: mostLikelyToDrinkPalette.ink, fontWeight: '800', fontSize: 16 },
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
  standingName: { color: '#FFFFFF', flex: 1, fontWeight: '700' },
  standingScore: { color: '#FFFFFF', fontWeight: '800' },
  logLine: { color: 'rgba(255,255,255,0.8)', marginBottom: theme.spacing.xs, lineHeight: 20 }
});
