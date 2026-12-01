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
  startVoting,
  submitAnswer
} from './PunchlinesEngine';
import { PunchlinesConfig, PunchlinesGameState, PunchlinesPublicView } from './PunchlinesTypes';
import { MAX_ROUNDS, MIN_ROUNDS } from './PunchlinesUtils';
import { punchlinesPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): PunchlinesConfig | null {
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

export default function PunchlinesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(
    () => parseConfig(params),
    [params.players, params.rounds]
  );
  const [state, setState] = useState<PunchlinesGameState | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start Punchlines.');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[punchlinesPalette.dark, punchlinesPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Punchlines</Text>
          <Text style={styles.body}>{error ?? 'Shuffling the prompts...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: PunchlinesGameState) => PunchlinesGameState) => {
    setState(current => (current ? update(current) : current));
  };

  const sendAnswer = () => {
    try {
      setState(current => (current ? submitAnswer(current, draft) : current));
      setDraft('');
    } catch (caught) {
      Alert.alert('Try again', caught instanceof Error ? caught.message : 'Write an answer first.');
    }
  };

  return (
    <LinearGradient colors={[punchlinesPalette.dark, '#100818']} style={styles.fill}>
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
          {view.phase === 'PROMPT' && <PromptCard view={view} onStart={() => act(beginWriting)} />}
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
            <WriteCard view={view} draft={draft} onChange={setDraft} onSubmit={sendAnswer} />
          )}
          {view.phase === 'READ' && <ReadCard view={view} onVote={() => act(startVoting)} />}
          {view.phase === 'VOTE' && (
            <VoteCard view={view} onVote={answerId => act(current => castVote(current, answerId))} />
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

function PromptCard({ view, onStart }: { view: PunchlinesPublicView; onStart: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>SAME PROMPT</Text>
      <View style={styles.card}>
        <Text style={styles.prompt}>{view.prompt?.text}</Text>
      </View>
      <Text style={styles.body}>Everyone writes a funny answer. Nobody sees the others until the vote.</Text>
      <Pressable style={styles.primary} onPress={onStart}>
        <Text style={styles.primaryText}>Write answers</Text>
      </Pressable>
    </View>
  );
}

function Handoff({ view, onReady }: { view: PunchlinesPublicView; onReady: () => void }) {
  const name = view.activePlayer?.name ?? 'the next player';
  const voting = view.phase === 'VOTE_HANDOFF';
  return (
    <View style={styles.block}>
      <Text style={styles.kicker}>PASS THE PHONE TO</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>
        {voting
          ? `${name} votes in private. Names stay off the answers.`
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
  onSubmit
}: {
  view: PunchlinesPublicView;
  draft: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, your answer</Text>
      <View style={styles.card}>
        <Text style={styles.prompt}>{view.prompt?.text}</Text>
      </View>
      <TextInput
        value={draft}
        onChangeText={onChange}
        placeholder="Write something funny"
        placeholderTextColor="rgba(255,255,255,0.45)"
        style={styles.input}
        maxLength={view.characterLimit}
        multiline
      />
      <Text style={styles.count}>{draft.trim().length} / {view.characterLimit}</Text>
      <Pressable style={styles.primary} onPress={onSubmit}>
        <Text style={styles.primaryText}>Lock it in</Text>
      </Pressable>
    </View>
  );
}

function ReadCard({ view, onVote }: { view: PunchlinesPublicView; onVote: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>READ THEM OUT</Text>
      <Text style={styles.promptSmall}>{view.prompt?.text}</Text>
      {view.answers.map((answer, index) => (
        <View key={answer.id} style={styles.card}>
          <Text style={styles.cardLabel}>Answer {index + 1}</Text>
          <Text style={styles.answer}>{answer.text}</Text>
        </View>
      ))}
      <Pressable style={styles.primary} onPress={onVote}>
        <Text style={styles.primaryText}>Vote in private</Text>
      </Pressable>
    </View>
  );
}

function VoteCard({ view, onVote }: { view: PunchlinesPublicView; onVote: (answerId: string) => void }) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, pick a favorite</Text>
      <Text style={styles.body}>You cannot vote for your own line.</Text>
      {view.answers.map((answer, index) => (
        <Pressable
          key={answer.id}
          style={[styles.card, answer.ownedByVoter && styles.cardOff]}
          disabled={answer.ownedByVoter}
          onPress={() => onVote(answer.id)}
        >
          <Text style={styles.cardLabel}>{answer.ownedByVoter ? 'Your answer' : `Answer ${index + 1}`}</Text>
          <Text style={styles.answer}>{answer.text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function ResultCard({ view, onNext }: { view: PunchlinesPublicView; onNext: () => void }) {
  const last = view.currentRound >= view.totalRounds;
  const top = Math.max(...view.answers.map(answer => answer.votes ?? 0));
  return (
    <View>
      <Text style={styles.kicker}>THE ROOM VOTED</Text>
      <Text style={styles.promptSmall}>{view.prompt?.text}</Text>
      {view.answers.map(answer => (
        <View key={answer.id} style={styles.card}>
          <Text style={styles.cardLabel}>{answer.authorName} · {answer.votes} {answer.votes === 1 ? 'vote' : 'votes'}</Text>
          <Text style={styles.answer}>{answer.text}</Text>
          {answer.votes === top && top > 0 ? <Text style={styles.winnerMark}>Favorite</Text> : null}
        </View>
      ))}
      <ScoreList view={view} />
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See the winner' : 'Next prompt'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: PunchlinesPublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const names = view.winners.map(winner => winner.name);
  const headline = !view.anyoneScored
    ? 'Nobody got a vote.'
    : names.length > 1
      ? `${names.join(' & ')} share the crown.`
      : `${names[0]} takes the crown.`;
  return (
    <View>
      <Text style={styles.kicker}>PUNCHLINES</Text>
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

function ScoreList({ view }: { view: PunchlinesPublicView }) {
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
  round: { color: punchlinesPalette.gold, fontWeight: '700' },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center'
  },
  block: { paddingTop: theme.spacing.lg },
  kicker: {
    color: punchlinesPalette.gold,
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
  prompt: { ...theme.typography.h2, color: '#FFFFFF', textAlign: 'center' },
  promptSmall: {
    ...theme.typography.body,
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    marginBottom: theme.spacing.lg
  },
  body: {
    ...theme.typography.body,
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    marginBottom: theme.spacing.lg
  },
  card: {
    backgroundColor: punchlinesPalette.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    width: '100%',
    alignSelf: 'stretch'
  },
  cardOff: { opacity: 0.45 },
  cardLabel: {
    color: punchlinesPalette.gold,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center'
  },
  answer: { color: '#FFFFFF', fontSize: 18, textAlign: 'center', fontWeight: '700' },
  winnerMark: {
    color: punchlinesPalette.dark,
    backgroundColor: punchlinesPalette.gold,
    alignSelf: 'center',
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.full,
    fontWeight: '800',
    overflow: 'hidden'
  },
  input: {
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    minHeight: 96,
    padding: theme.spacing.md,
    textAlignVertical: 'top',
    marginBottom: theme.spacing.sm
  },
  count: {
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'right',
    marginBottom: theme.spacing.md
  },
  primary: {
    backgroundColor: punchlinesPalette.deep,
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
  scoreValue: { color: punchlinesPalette.gold, fontWeight: '800' }
});
