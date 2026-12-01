import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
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
  confirmHandoff,
  createGame,
  nextRound,
  passGuess,
  publicView,
  resetGame,
  revealToGuesser,
  submitClue,
  submitGuess
} from './JustOneEngine';
import { JustOneConfig, JustOneGameState, JustOnePublicView } from './JustOneTypes';
import { MAX_ROUNDS, MIN_ROUNDS } from './JustOneUtils';
import { justOnePalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): JustOneConfig | null {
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

export default function JustOneScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<JustOneGameState | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start Just One.');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[justOnePalette.dark, justOnePalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Just One</Text>
          <Text style={styles.body}>{error ?? 'Dealing a secret word...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: JustOneGameState) => JustOneGameState) => {
    try {
      const next = update(state);
      setMessage(null);
      setDraft('');
      setState(next);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[justOnePalette.dark, '#090714']} style={styles.fill}>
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
            <Text style={styles.score}>Table {view.score}</Text>
            {view.phase === 'CLUE_HANDOFF' && (
              <Handoff
                kicker="PASS THE PHONE TO"
                name={view.activePlayer?.name ?? 'the next player'}
                body={`${view.guesserName} is guessing and should look away. ${view.activePlayer?.name} writes clue ${view.clueNumber} of ${view.clueCount}.`}
                action="I'm ready"
                onReady={() => act(confirmHandoff)}
              />
            )}
            {view.phase === 'CLUE' && (
              <Clue
                view={view}
                draft={draft}
                message={message}
                onChange={setDraft}
                onSubmit={() => act(current => submitClue(current, draft))}
              />
            )}
            {view.phase === 'WIPE' && (
              <Wipe view={view} onContinue={() => act(revealToGuesser)} />
            )}
            {view.phase === 'GUESS_HANDOFF' && (
              <Handoff
                kicker="PASS THE PHONE TO"
                name={view.guesserName}
                body="The word and the wiped clues are hidden. You will see only what is left."
                action="Show my clues"
                onReady={() => act(confirmHandoff)}
              />
            )}
            {view.phase === 'GUESS' && (
              <Guess
                view={view}
                draft={draft}
                message={message}
                onChange={setDraft}
                onSubmit={() => act(current => submitGuess(current, draft))}
                onPass={() => act(passGuess)}
              />
            )}
            {view.phase === 'ROUND_RESULT' && (
              <RoundResult view={view} onNext={() => act(nextRound)} />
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

function Handoff({
  kicker,
  name,
  body,
  action,
  onReady
}: {
  kicker: string;
  name: string;
  body: string;
  action: string;
  onReady: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{kicker}</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>{body}</Text>
      <Pressable style={styles.primary} onPress={onReady}>
        <Text style={styles.primaryText}>{action}</Text>
      </Pressable>
    </View>
  );
}

function Clue({
  view,
  draft,
  message,
  onChange,
  onSubmit
}: {
  view: JustOnePublicView;
  draft: string;
  message: string | null;
  onChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, your clue</Text>
      <View style={styles.card}>
        <Text style={styles.word}>{view.secretWord}</Text>
      </View>
      <Text style={styles.body}>
        One word only. {view.guesserName} must not see this screen. Matching clues will be wiped.
      </Text>
      <TextInput
        value={draft}
        onChangeText={onChange}
        placeholder="One word"
        placeholderTextColor="rgba(255,255,255,0.4)"
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
      {message ? <Text style={styles.error}>{message}</Text> : null}
      <Pressable style={styles.primary} onPress={onSubmit}>
        <Text style={styles.primaryText}>Lock clue</Text>
      </Pressable>
    </View>
  );
}

function Wipe({ view, onContinue }: { view: JustOnePublicView; onContinue: () => void }) {
  const kept = view.kept ?? [];
  const removed = view.removed ?? [];
  return (
    <View>
      <Text style={styles.kicker}>BEFORE {view.guesserName.toUpperCase()} LOOKS</Text>
      <Text style={styles.hero}>Clues wiped</Text>
      <Text style={styles.body}>
        The secret word was {view.secretWord}. Duplicates and giveaways are gone. {view.guesserName} will not see them.
      </Text>
      <Text style={styles.section}>Still in play</Text>
      {kept.length === 0 ? (
        <Text style={styles.empty}>Nothing survived. The guesser gets a blank page.</Text>
      ) : (
        kept.map(clue => (
          <View key={`${clue.playerName}-${clue.text}`} style={[styles.row, styles.keptRow]}>
            <Text style={styles.rowText}>{clue.text}</Text>
            <Text style={styles.rowMeta}>{clue.playerName}</Text>
          </View>
        ))
      )}
      <Text style={styles.section}>Wiped</Text>
      {removed.length === 0 ? (
        <Text style={styles.empty}>Every clue was different.</Text>
      ) : (
        removed.map(clue => (
          <View key={`${clue.reason}-${clue.playerName}-${clue.text}`} style={[styles.row, styles.wipedRow]}>
            <Text style={styles.rowText}>{clue.text}</Text>
            <Text style={styles.rowMeta}>
              {clue.playerName} · {clue.reason === 'duplicate' ? 'duplicate' : 'too close'}
            </Text>
          </View>
        ))
      )}
      <Pressable style={styles.primary} onPress={onContinue}>
        <Text style={styles.primaryText}>Hide this and pass the phone</Text>
      </Pressable>
    </View>
  );
}

function Guess({
  view,
  draft,
  message,
  onChange,
  onSubmit,
  onPass
}: {
  view: JustOnePublicView;
  draft: string;
  message: string | null;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onPass: () => void;
}) {
  const clues = view.guesserClues ?? [];
  return (
    <View>
      <Text style={styles.kicker}>{view.guesserName}, your clues</Text>
      {clues.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.take}>Every clue was wiped.</Text>
        </View>
      ) : (
        <View style={styles.clueWrap}>
          {clues.map(clue => (
            <View key={clue} style={styles.clueChip}>
              <Text style={styles.clueText}>{clue}</Text>
            </View>
          ))}
        </View>
      )}
      <Text style={styles.body}>These are the only clues left. Guess the secret word.</Text>
      <TextInput
        value={draft}
        onChangeText={onChange}
        placeholder="Your guess"
        placeholderTextColor="rgba(255,255,255,0.4)"
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
      {message ? <Text style={styles.error}>{message}</Text> : null}
      <Pressable style={styles.primary} onPress={onSubmit}>
        <Text style={styles.primaryText}>Guess</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onPass}>
        <Text style={styles.secondaryText}>Pass</Text>
      </Pressable>
    </View>
  );
}

function RoundResult({ view, onNext }: { view: JustOnePublicView; onNext: () => void }) {
  const last = view.currentRound >= view.totalRounds;
  return (
    <View>
      <Text style={styles.kicker}>{view.correct ? 'THE TABLE SCORES' : 'MISSED IT'}</Text>
      <View style={styles.card}>
        <Text style={styles.word}>{view.secretWord}</Text>
      </View>
      <Text style={styles.body}>
        {view.guesserName} {view.guess ? `guessed “${view.guess}”.` : 'passed.'} The table has {view.score} {view.score === 1 ? 'point' : 'points'}.
      </Text>
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See the score' : 'Next round'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: JustOnePublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>JUST ONE</Text>
      <Text style={styles.hero}>{view.score} of {view.totalRounds}</Text>
      <Text style={styles.body}>That is the table score. One point for every secret word the guesser named.</Text>
      {(view.log ?? []).map((entry, index) => (
        <View key={`${entry.word}-${index}`} style={styles.row}>
          <Text style={styles.rowText}>{entry.word}</Text>
          <Text style={styles.rowMeta}>{entry.guesserName} · {entry.correct ? 'got it' : 'missed'}</Text>
        </View>
      ))}
      <Pressable style={styles.primary} onPress={onAgain}>
        <Text style={styles.primaryText}>Play again</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onMenu}>
        <Text style={styles.secondaryText}>Main menu</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centered: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm
  },
  back: { color: '#FFFFFF', fontWeight: '700' },
  round: { color: justOnePalette.gold, fontWeight: '800' },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl
  },
  score: {
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '700',
    marginBottom: theme.spacing.md
  },
  kicker: {
    color: justOnePalette.gold,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: theme.spacing.sm
  },
  title: { ...theme.typography.h1, color: '#FFFFFF' },
  hero: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '800',
    marginBottom: theme.spacing.md
  },
  body: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: theme.spacing.md
  },
  card: {
    backgroundColor: justOnePalette.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  word: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '800',
    textTransform: 'capitalize'
  },
  take: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  section: {
    color: '#FFFFFF',
    fontWeight: '800',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm
  },
  empty: { color: 'rgba(255,255,255,0.7)', marginBottom: theme.spacing.sm },
  row: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm
  },
  keptRow: { borderLeftWidth: 4, borderLeftColor: justOnePalette.kept },
  wipedRow: { borderLeftWidth: 4, borderLeftColor: justOnePalette.wiped },
  rowText: { color: '#FFFFFF', fontWeight: '800', fontSize: 18, textTransform: 'capitalize' },
  rowMeta: { color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  clueWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md
  },
  clueChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm
  },
  clueText: { color: justOnePalette.ink, fontWeight: '800', fontSize: 18 },
  input: {
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: 18,
    marginBottom: theme.spacing.sm
  },
  error: { color: justOnePalette.wiped, fontWeight: '700', marginBottom: theme.spacing.sm },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  primaryText: { color: justOnePalette.ink, fontWeight: '800', fontSize: 16 },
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
