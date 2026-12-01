import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  beginGuessing,
  confirmHandoff,
  createGame,
  nextRound,
  publicView,
  resetGame,
  submitGuess,
  submitStatements
} from './TwoTruthsEngine';
import { TwoTruthsConfig, TwoTruthsGameState, TwoTruthsPublicView } from './TwoTruthsTypes';
import { COMPOSE_HINTS, MAX_ROUNDS, MIN_ROUNDS } from './TwoTruthsUtils';
import { twoTruthsPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): TwoTruthsConfig | null {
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

export default function TwoTruthsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<TwoTruthsGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [drafts, setDrafts] = useState(['', '', '']);
  const [lieIndex, setLieIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!config) {
      setError('This game setup is missing. Go back and start again.');
      setState(null);
      return;
    }
    try {
      setState(createGame(config));
      setError(null);
      setDrafts(['', '', '']);
      setLieIndex(null);
    } catch (caught) {
      setState(null);
      setError(caught instanceof Error ? caught.message : 'Could not start Two Truths, One Lie: After Dark');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[twoTruthsPalette.dark, twoTruthsPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Two Truths, One Lie</Text>
          <Text style={styles.body}>{error ?? 'Shuffling the room...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: TwoTruthsGameState) => TwoTruthsGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[twoTruthsPalette.dark, '#1A0B2E']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}>
            <Text style={styles.back}>Main menu</Text>
          </Pressable>
          <Text style={styles.round}>
            {view.phase === 'GAME_OVER' ? 'Recap' : `Round ${view.currentRound} / ${view.totalRounds}`}
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.strip}>Storyteller · {view.storytellerName}</Text>
          {view.phase === 'STORY_HANDOFF' && (
            <Handoff
              name={view.storytellerName}
              body="Everyone else looks away. You will lock in two truths and one lie."
              onReady={() => act(confirmHandoff)}
            />
          )}
          {view.phase === 'COMPOSE' && (
            <Compose
              drafts={drafts}
              lieIndex={lieIndex}
              message={message}
              onChange={(index, value) => setDrafts(current => current.map((item, i) => (i === index ? value : item)))}
              onPickLie={setLieIndex}
              onLock={() => {
                if (lieIndex === null) {
                  setMessage('Mark which statement is the lie.');
                  return;
                }
                act(current => submitStatements(current, drafts, lieIndex));
                setDrafts(['', '', '']);
                setLieIndex(null);
              }}
            />
          )}
          {view.phase === 'READ_ALOUD' && view.statements && (
            <Statements
              title="READ THESE OUT LOUD"
              body="The storyteller reads all three. Then pass the phone for private guesses."
              statements={view.statements}
              action="Start guessing"
              onAction={() => act(beginGuessing)}
            />
          )}
          {view.phase === 'GUESS_HANDOFF' && view.statements && (
            <Handoff
              name={view.activePlayer?.name ?? 'Next player'}
              body={`Guess ${view.guessNumber} of ${view.guessCount}. Everyone else looks away.`}
              onReady={() => act(confirmHandoff)}
            />
          )}
          {view.phase === 'GUESS' && view.statements && (
            <Guess
              playerName={view.activePlayer?.name ?? 'Player'}
              statements={view.statements}
              message={message}
              onPick={index => act(current => submitGuess(current, index))}
            />
          )}
          {view.phase === 'REVEAL' && view.statements && (
            <Reveal
              view={view}
              last={view.currentRound >= view.totalRounds}
              onNext={() => act(nextRound)}
            />
          )}
          {view.phase === 'GAME_OVER' && (
            <GameOver
              view={view}
              onAgain={() => {
                setDrafts(['', '', '']);
                setLieIndex(null);
                setState(current => (current ? resetGame(current) : current));
              }}
              onMenu={() => setExitOpen(true)}
            />
          )}
        </ScrollView>
        <ExitModal visible={exitOpen} onCancel={() => setExitOpen(false)} onConfirm={leave} />
      </SafeAreaView>
    </LinearGradient>
  );
}

function Handoff({ name, body, onReady }: { name: string; body: string; onReady: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>PASS THE PHONE TO</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>{body}</Text>
      <Pressable style={styles.primary} onPress={onReady}>
        <Text style={styles.primaryText}>Ready</Text>
      </Pressable>
    </View>
  );
}

function Compose({
  drafts,
  lieIndex,
  message,
  onChange,
  onPickLie,
  onLock
}: {
  drafts: string[];
  lieIndex: number | null;
  message: string | null;
  onChange: (index: number, value: string) => void;
  onPickLie: (index: number) => void;
  onLock: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>LOCK TWO TRUTHS AND ONE LIE</Text>
      <Text style={styles.body}>Spicy dating, crushes, or awkward nights. Tap the statement that is the lie.</Text>
      {drafts.map((draft, index) => (
        <View key={index} style={styles.inputBlock}>
          <Text style={styles.inputLabel}>{COMPOSE_HINTS[index]}</Text>
          <TextInput
            value={draft}
            onChangeText={value => onChange(index, value)}
            placeholder={`Statement ${['A', 'B', 'C'][index]}`}
            placeholderTextColor="rgba(255,255,255,0.4)"
            style={styles.input}
            multiline
          />
          <Pressable
            style={[styles.lieMark, lieIndex === index && styles.lieMarkOn]}
            onPress={() => onPickLie(index)}
          >
            <Text style={[styles.lieMarkText, lieIndex === index && styles.lieMarkTextOn]}>
              {lieIndex === index ? 'This is the lie' : 'Mark as lie'}
            </Text>
          </Pressable>
        </View>
      ))}
      {message && <Text style={styles.message}>{message}</Text>}
      <Pressable style={styles.primary} onPress={onLock}>
        <Text style={styles.primaryText}>Lock statements</Text>
      </Pressable>
    </View>
  );
}

function Statements({
  title,
  body,
  statements,
  action,
  onAction
}: {
  title: string;
  body: string;
  statements: NonNullable<TwoTruthsPublicView['statements']>;
  action: string;
  onAction: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {statements.map(item => (
        <View key={item.index} style={styles.card}>
          <Text style={styles.cardLabel}>{item.label}</Text>
          <Text style={styles.cardText}>{item.text}</Text>
        </View>
      ))}
      <Pressable style={styles.primary} onPress={onAction}>
        <Text style={styles.primaryText}>{action}</Text>
      </Pressable>
    </View>
  );
}

function Guess({
  playerName,
  statements,
  message,
  onPick
}: {
  playerName: string;
  statements: NonNullable<TwoTruthsPublicView['statements']>;
  message: string | null;
  onPick: (index: number) => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{playerName}, pick the lie</Text>
      <Text style={styles.body}>Your guess stays hidden until the reveal.</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {statements.map(item => (
        <Pressable key={item.index} style={styles.seat} onPress={() => onPick(item.index)}>
          <Text style={styles.seatLabel}>{item.label}</Text>
          <Text style={styles.seatText}>{item.text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Reveal({
  view,
  last,
  onNext
}: {
  view: TwoTruthsPublicView;
  last: boolean;
  onNext: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>THE LIE WAS</Text>
      <Text style={styles.hero}>Statement {view.lieLabel}</Text>
      <Text style={styles.body}>
        {view.storytellerDrinks
          ? 'Someone caught it — the storyteller drinks.'
          : 'Nobody caught it — only wrong guessers drink.'}
      </Text>
      <View style={styles.card}>
        {view.guessResults?.map(row => (
          <Text key={row.playerName} style={styles.logLine}>
            {row.playerName} picked {row.pickedLabel} — {row.correct ? 'correct' : 'drinks'}
          </Text>
        ))}
      </View>
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See recap' : 'Next storyteller'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: TwoTruthsPublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>AFTER DARK</Text>
      <Text style={styles.hero}>Sips tonight</Text>
      <View style={styles.card}>
        {view.standings.map(row => (
          <Text key={row.name} style={styles.logLine}>
            {row.name} — {row.drinks} {row.drinks === 1 ? 'sip' : 'sips'}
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
  round: { color: twoTruthsPalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  strip: { color: 'rgba(255,255,255,0.75)', marginBottom: theme.spacing.md, fontWeight: '700' },
  kicker: { color: twoTruthsPalette.gold, fontWeight: '800', letterSpacing: 1, marginBottom: theme.spacing.sm },
  hero: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', lineHeight: 40, marginBottom: theme.spacing.md },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.lg },
  message: { color: twoTruthsPalette.lie, fontWeight: '700', marginBottom: theme.spacing.md },
  inputBlock: { marginBottom: theme.spacing.md },
  inputLabel: { color: '#FFFFFF', fontWeight: '700', marginBottom: theme.spacing.xs },
  input: {
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    minHeight: 72,
    textAlignVertical: 'top'
  },
  lieMark: {
    marginTop: theme.spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center'
  },
  lieMarkOn: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  lieMarkText: { color: '#FFFFFF', fontWeight: '700' },
  lieMarkTextOn: { color: twoTruthsPalette.ink },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  primaryText: { color: twoTruthsPalette.ink, fontWeight: '800', fontSize: 16 },
  ghost: { alignItems: 'center', paddingVertical: theme.spacing.md },
  ghostText: { color: 'rgba(255,255,255,0.75)', fontWeight: '700' },
  card: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  cardLabel: { color: twoTruthsPalette.gold, fontWeight: '800', marginBottom: theme.spacing.xs },
  cardText: { color: '#FFFFFF', lineHeight: 22 },
  seat: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm
  },
  seatLabel: { color: twoTruthsPalette.ink, fontWeight: '800', fontSize: 18 },
  seatText: { color: twoTruthsPalette.ink, marginTop: 4, lineHeight: 20 },
  logLine: { color: 'rgba(255,255,255,0.85)', marginBottom: theme.spacing.xs, lineHeight: 22 }
});