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
  drawAgain,
  guess,
  nextRide,
  publicView,
  resetGame
} from './RideEngine';
import { RideCardView, RideConfig, RideGameState, RidePublicView } from './RideTypes';
import { MAX_RIDES, MIN_RIDES } from './RideUtils';
import { ridePalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): RideConfig | null {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const rides = Number(readParam(params.rides));
    if (!Array.isArray(players)) {
      return null;
    }
    if (!Number.isInteger(rides) || rides < MIN_RIDES || rides > MAX_RIDES) {
      return null;
    }
    return { players, totalRides: rides };
  } catch {
    return null;
  }
}

export default function RideScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rides]);
  const [state, setState] = useState<RideGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);

  useEffect(() => {
    if (!config) {
      setError('This ride is missing its setup. Go back and start again.');
      setState(null);
      return;
    }
    try {
      setState(createGame(config));
      setError(null);
    } catch (caught) {
      setState(null);
      setError(caught instanceof Error ? caught.message : 'Could not start Ride the Bus.');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[ridePalette.dark, ridePalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Ride the Bus</Text>
          <Text style={styles.body}>{error ?? 'Shuffling the deck...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: RideGameState) => RideGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[ridePalette.dark, '#0C0A06']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}>
            <Text style={styles.back}>Main menu</Text>
          </Pressable>
          <Text style={styles.round}>
            {view.phase === 'GAME_OVER' ? 'Final' : `Ride ${view.rideNumber} / ${view.totalRides}`}
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.score}>
            {view.standings[0]?.name ?? 'Rider'} · {view.standings[0]?.rides ?? 0} ridden
          </Text>
          {view.phase === 'HANDOFF' && (
            <View>
              <Text style={styles.kicker}>PASS THE PHONE TO</Text>
              <Text style={styles.hero}>{view.riderName}</Text>
              <Text style={styles.body}>Four calls. The card stays hidden until you make each one.</Text>
              <Pressable style={styles.primary} onPress={() => act(confirmHandoff)}>
                <Text style={styles.primaryText}>Deal me in</Text>
              </Pressable>
            </View>
          )}
          {view.phase === 'GUESS' && (
            <Guess view={view} message={message} onCall={choice => act(current => guess(current, choice))} />
          )}
          {view.phase === 'PUSH' && (
            <View>
              <Text style={styles.kicker}>{view.stageLabel}</Text>
              <CardRow cards={view.cards} />
              {view.lastCard ? <CardView card={view.lastCard} aside /> : null}
              <Text style={styles.body}>
                {view.stage === 'WINDOW'
                  ? 'That card landed on the edge. It does not count.'
                  : 'Same rank. It does not count.'}
              </Text>
              <Pressable style={styles.primary} onPress={() => act(drawAgain)}>
                <Text style={styles.primaryText}>Draw again</Text>
              </Pressable>
            </View>
          )}
          {view.phase === 'RIDE_RESULT' && (
            <Result view={view} onNext={() => act(nextRide)} />
          )}
          {view.phase === 'GAME_OVER' && (
            <Final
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

function Guess({
  view,
  message,
  onCall
}: {
  view: RidePublicView;
  message: string | null;
  onCall: (choice: string) => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>Card {view.cardNumber} of 4 · {view.stageLabel}</Text>
      <Text style={styles.heroSmall}>{view.riderName}</Text>
      <CardRow cards={view.cards} />
      <Text style={styles.prompt}>{view.prompt}</Text>
      <View style={styles.choiceGrid}>
        {view.choices?.map(choice => (
          <Pressable key={choice.id} style={styles.choice} onPress={() => onCall(choice.id)}>
            <Text style={[styles.choiceText, choice.id === 'red' && styles.redText, choice.id === 'black' && styles.blackText]}>
              {choice.label}
            </Text>
          </Pressable>
        ))}
      </View>
      {message ? <Text style={styles.error}>{message}</Text> : null}
    </View>
  );
}

function Result({ view, onNext }: { view: RidePublicView; onNext: () => void }) {
  const last = view.rideNumber >= view.totalRides;
  const title = view.completed ? `${view.riderName} rode the bus` : `${view.riderName} fell off`;
  return (
    <View>
      <Text style={styles.kicker}>{view.completed ? 'Clear' : view.fellAt}</Text>
      <Text style={styles.heroSmall}>{title}</Text>
      <CardRow cards={view.cards} />
      <Text style={styles.body}>
        {view.completed
          ? 'All four calls landed.'
          : 'A miss ends the ride. House rule: that miss is a sip.'}
      </Text>
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See the board' : 'Next ride'}</Text>
      </Pressable>
    </View>
  );
}

function Final({
  view,
  onAgain,
  onMenu
}: {
  view: RidePublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const top = view.standings[0]?.rides ?? 0;
  const winners = view.standings.filter(standing => standing.rides === top);
  const title = top === 0
    ? 'Nobody rode the bus'
    : winners.length > 1
      ? `${winners.map(winner => winner.name).join(' & ')} rode it most`
      : `${winners[0].name} rode it most`;
  return (
    <View>
      <Text style={styles.kicker}>Final</Text>
      <Text style={styles.heroSmall}>{title}</Text>
      {view.standings.map((standing, index) => (
        <View key={standing.name} style={styles.row}>
          <Text style={styles.rowText}>{index + 1}. {standing.name}</Text>
          <Text style={styles.rowMeta}>{standing.rides} ridden</Text>
        </View>
      ))}
      {view.log?.map(entry => (
        <View key={`${entry.ride}-${entry.riderName}`} style={styles.row}>
          <Text style={styles.rowText}>{entry.riderName}</Text>
          <Text style={styles.rowMeta}>{entry.completed ? 'Rode the bus' : 'Fell off'} · {entry.cards.join('  ')}</Text>
        </View>
      ))}
      <Pressable style={styles.primary} onPress={onAgain}>
        <Text style={styles.primaryText}>Ride again</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onMenu}>
        <Text style={styles.secondaryText}>Main menu</Text>
      </Pressable>
    </View>
  );
}

function CardRow({ cards }: { cards: RideCardView[] }) {
  if (cards.length === 0) {
    return <Text style={styles.empty}>No cards face up yet.</Text>;
  }
  return (
    <View style={styles.cardRow}>
      {cards.map((card, index) => (
        <CardView key={`${card.label}-${index}`} card={card} />
      ))}
    </View>
  );
}

function CardView({ card, aside }: { card: RideCardView; aside?: boolean }) {
  return (
    <View style={[styles.playingCard, aside && styles.asideCard]}>
      <Text style={[styles.cardLabel, card.color === 'red' ? styles.redText : styles.blackText]}>{card.label}</Text>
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
  round: { color: ridePalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl },
  score: { color: 'rgba(255,255,255,0.7)', fontWeight: '700', marginBottom: theme.spacing.md },
  kicker: {
    color: ridePalette.gold,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: theme.spacing.sm
  },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  hero: { color: '#FFFFFF', fontSize: 40, fontWeight: '800', marginBottom: theme.spacing.md },
  heroSmall: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', marginBottom: theme.spacing.md },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.md },
  prompt: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', lineHeight: 30, marginBottom: theme.spacing.md },
  empty: { color: 'rgba(255,255,255,0.7)', marginBottom: theme.spacing.md },
  cardRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  playingCard: {
    width: 72,
    height: 104,
    borderRadius: theme.borderRadius.md,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  asideCard: { opacity: 0.55 },
  cardLabel: { fontSize: 26, fontWeight: '800' },
  redText: { color: ridePalette.red },
  blackText: { color: ridePalette.black },
  choiceGrid: { gap: theme.spacing.sm },
  choice: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  choiceText: { color: ridePalette.ink, fontWeight: '800', fontSize: 18 },
  error: { color: ridePalette.miss, fontWeight: '700', marginTop: theme.spacing.sm },
  row: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm
  },
  rowText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  rowMeta: { color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  primaryText: { color: ridePalette.ink, fontWeight: '800', fontSize: 16 },
  secondary: {
    borderColor: 'rgba(255,255,255,0.45)',
    borderWidth: 1,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  secondaryText: { color: '#FFFFFF', fontWeight: '800' }
});
