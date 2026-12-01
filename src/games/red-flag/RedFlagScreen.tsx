import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  beginWriting,
  castVote,
  confirmHandoff,
  createGame,
  nextRound,
  publicView,
  resetGame,
  submitFlag
} from './RedFlagEngine';
import { RedFlagConfig, RedFlagGameState, RedFlagPublicView } from './RedFlagTypes';
import { MAX_ROUNDS, MIN_ROUNDS } from './RedFlagUtils';
import { redFlagPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): RedFlagConfig | null {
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

export default function RedFlagScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<RedFlagGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [draft, setDraft] = useState('');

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
      setError(caught instanceof Error ? caught.message : 'Could not start Red Flag.');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[redFlagPalette.dark, redFlagPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Red Flag</Text>
          <Text style={styles.body}>{error ?? 'Dealing the dates...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: RedFlagGameState) => RedFlagGameState) => {
    setState(current => (current ? update(current) : current));
  };

  const attach = (dateId: string) => {
    try {
      setState(current => (current ? submitFlag(current, draft, dateId) : current));
      setDraft('');
    } catch (caught) {
      Alert.alert('Try again', caught instanceof Error ? caught.message : 'Write a dealbreaker first.');
    }
  };

  return (
    <LinearGradient colors={[redFlagPalette.dark, '#12060A']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}>
            <Text style={styles.back}>Main menu</Text>
          </Pressable>
          <Text style={styles.round}>
            {view.phase === 'GAME_OVER' ? 'Final' : `Round ${view.currentRound} / ${view.totalRounds}`}
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {view.phase === 'DATES' && <DatesCard view={view} onStart={() => act(beginWriting)} />}
          {(view.phase === 'WRITE_HANDOFF' || view.phase === 'VOTE_HANDOFF') && (
            <Handoff
              view={view}
              onReady={() => {
                setDraft('');
                act(confirmHandoff);
              }}
            />
          )}
          {view.phase === 'WRITE' && (
            <WriteCard view={view} draft={draft} onChange={setDraft} onAttach={attach} />
          )}
          {view.phase === 'VOTE' && (
            <VoteCard view={view} onVote={dateId => act(current => castVote(current, dateId))} />
          )}
          {view.phase === 'RESULT' && <ResultCard view={view} onNext={() => act(nextRound)} />}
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

function DatesCard({ view, onStart }: { view: RedFlagPublicView; onStart: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>TWO DATES</Text>
      {view.dates.map((date, index) => (
        <View key={date.id} style={styles.card}>
          <Text style={styles.cardLabel}>Date {index + 1}</Text>
          <Text style={styles.dateText}>{date.text}</Text>
        </View>
      ))}
      <Text style={styles.body}>Each player will secretly add one dealbreaker to one of these dates.</Text>
      <Pressable style={styles.primary} onPress={onStart}>
        <Text style={styles.primaryText}>Add dealbreakers</Text>
      </Pressable>
    </View>
  );
}

function Handoff({ view, onReady }: { view: RedFlagPublicView; onReady: () => void }) {
  const name = view.activePlayer?.name ?? 'the next player';
  const voting = view.phase === 'VOTE_HANDOFF';
  return (
    <View style={styles.block}>
      <Text style={styles.kicker}>PASS THE PHONE TO</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>
        {voting
          ? `${name} picks the date they would still take. Dealbreakers stay anonymous.`
          : `Only ${name} should see the next screen.`}
      </Text>
      <Pressable style={styles.primary} onPress={onReady}>
        <Text style={styles.primaryText}>Ready</Text>
      </Pressable>
    </View>
  );
}

function WriteCard({
  view,
  draft,
  onChange,
  onAttach
}: {
  view: RedFlagPublicView;
  draft: string;
  onChange: (value: string) => void;
  onAttach: (dateId: string) => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, add a dealbreaker</Text>
      <TextInput
        value={draft}
        onChangeText={onChange}
        placeholder="The secret catch"
        placeholderTextColor="rgba(255,255,255,0.45)"
        style={styles.input}
        maxLength={view.characterLimit}
        multiline
      />
      <Text style={styles.count}>{draft.trim().length} / {view.characterLimit}</Text>
      {view.dates.map((date, index) => (
        <Pressable key={date.id} style={styles.card} onPress={() => onAttach(date.id)}>
          <Text style={styles.cardLabel}>Attach it to date {index + 1}</Text>
          <Text style={styles.dateText}>{date.text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function VoteCard({ view, onVote }: { view: RedFlagPublicView; onVote: (dateId: string) => void }) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, which date would you still take?</Text>
      {view.dates.map((date, index) => (
        <Pressable key={date.id} style={styles.card} onPress={() => onVote(date.id)}>
          <Text style={styles.cardLabel}>Date {index + 1}</Text>
          <Text style={styles.dateText}>{date.text}</Text>
          {date.flags.length === 0 ? (
            <Text style={styles.flag}>No dealbreakers.</Text>
          ) : (
            date.flags.map(flag => (
              <Text key={flag.id} style={styles.flag}>Red flag: {flag.text}</Text>
            ))
          )}
        </Pressable>
      ))}
    </View>
  );
}

function ResultCard({ view, onNext }: { view: RedFlagPublicView; onNext: () => void }) {
  const last = view.currentRound >= view.totalRounds;
  const chosen = view.dates.find(date => date.chosen);
  return (
    <View>
      <Text style={styles.kicker}>{view.tied ? 'SPLIT DECISION' : 'THE ROOM WOULD STILL TAKE'}</Text>
      <Text style={styles.body}>
        {view.tied
          ? 'The vote tied, so nobody scores.'
          : chosen?.text ?? 'One of the dates.'}
      </Text>
      {view.dates.map((date, index) => (
        <View key={date.id} style={[styles.card, date.chosen && styles.cardChosen]}>
          <Text style={styles.cardLabel}>Date {index + 1} · {date.votes} {date.votes === 1 ? 'vote' : 'votes'}</Text>
          <Text style={styles.dateText}>{date.text}</Text>
          {date.flags.length === 0 ? <Text style={styles.flag}>No dealbreakers.</Text> : null}
          {date.flags.map(flag => (
            <Text key={flag.id} style={styles.flag}>{flag.authorName}: {flag.text}</Text>
          ))}
        </View>
      ))}
      <ScoreList view={view} />
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See the winner' : 'Next dates'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: RedFlagPublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const names = view.winners.map(winner => winner.name);
  const headline = !view.anyoneScored
    ? 'Nobody kept a date alive.'
    : names.length > 1
      ? `${names.join(' & ')} share the crown.`
      : `${names[0]} takes the crown.`;
  return (
    <View>
      <Text style={styles.kicker}>RED FLAG</Text>
      <Text style={styles.heroSmall}>{headline}</Text>
      <ScoreList view={view} />
      <Pressable style={styles.primary} onPress={onAgain}>
        <Text style={styles.primaryText}>Play again</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onMenu}>
        <Text style={styles.secondaryText}>Main menu</Text>
      </Pressable>
    </View>
  );
}

function ScoreList({ view }: { view: RedFlagPublicView }) {
  return (
    <View style={styles.card}>
      {view.leaderboard.map(entry => (
        <View key={entry.id} style={styles.scoreRow}>
          <Text style={styles.scoreName}>{entry.rank}. {entry.name}</Text>
          <Text style={styles.scoreValue}>{entry.score}</Text>
        </View>
      ))}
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
  round: { color: redFlagPalette.gold, fontWeight: '700' },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center'
  },
  block: { paddingTop: theme.spacing.lg },
  kicker: {
    color: redFlagPalette.gold,
    fontWeight: '800',
    letterSpacing: 1.2,
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  title: {
    ...theme.typography.h1,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  hero: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  heroSmall: {
    ...theme.typography.h2,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  body: {
    ...theme.typography.body,
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    marginBottom: theme.spacing.lg
  },
  card: {
    backgroundColor: redFlagPalette.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    width: '100%',
    alignSelf: 'stretch'
  },
  cardChosen: { borderWidth: 2, borderColor: redFlagPalette.gold },
  cardLabel: {
    color: redFlagPalette.gold,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center'
  },
  dateText: { color: '#FFFFFF', fontSize: 18, textAlign: 'center', fontWeight: '700' },
  flag: {
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    marginTop: theme.spacing.sm
  },
  input: {
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    minHeight: 88,
    padding: theme.spacing.md,
    textAlignVertical: 'top',
    marginBottom: theme.spacing.sm
  },
  count: { color: 'rgba(255,255,255,0.7)', textAlign: 'right', marginBottom: theme.spacing.md },
  primary: {
    backgroundColor: redFlagPalette.deep,
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginBottom: theme.spacing.md
  },
  primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  secondary: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  secondaryText: { color: '#FFFFFF', fontWeight: '700' },
  scoreRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6
  },
  scoreName: { color: '#FFFFFF', fontWeight: '700', flexShrink: 1, paddingRight: 12 },
  scoreValue: { color: redFlagPalette.gold, fontWeight: '800' }
});
