import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import { twentyQuestionsPalette } from './palette';
import {
  acceptGuess,
  answerQuestion,
  confirmHandoff,
  createGame,
  missFinalGuess,
  nextRound,
  pickSecret,
  publicView,
  rejectGuess,
  requestGuess,
  resetGame,
  tick
} from './TwentyQuestionsEngine';
import {
  SecretCategory,
  TimerOption,
  TwentyQuestionsConfig,
  TwentyQuestionsGameState,
  TwentyQuestionsPublicView
} from './TwentyQuestionsTypes';
import {
  CATEGORIES,
  categoryLabel,
  formatTimer,
  isTimerOption,
  MAX_ROUNDS,
  MIN_ROUNDS
} from './TwentyQuestionsUtils';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): TwentyQuestionsConfig | null {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const categories = JSON.parse(readParam(params.categories)) as SecretCategory[];
    const rounds = Number(readParam(params.rounds));
    const timer = Number(readParam(params.timer));
    if (!Array.isArray(players) || !Array.isArray(categories)) {
      return null;
    }
    if (categories.some(category => !CATEGORIES.includes(category))) {
      return null;
    }
    if (!Number.isInteger(rounds) || rounds < MIN_ROUNDS || rounds > MAX_ROUNDS) {
      return null;
    }
    if (!isTimerOption(timer)) {
      return null;
    }
    return { players, categories, totalRounds: rounds, timerSeconds: timer as TimerOption };
  } catch {
    return null;
  }
}

export default function TwentyQuestionsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(
    () => parseConfig(params),
    [params.players, params.categories, params.rounds, params.timer]
  );
  const [state, setState] = useState<TwentyQuestionsGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start 20 Questions.');
    }
  }, [config]);

  useEffect(() => {
    if (state?.phase !== 'QUESTION') {
      return;
    }
    const id = setInterval(() => {
      setState(current => (current && current.phase === 'QUESTION' ? tick(current) : current));
    }, 1000);
    return () => clearInterval(id);
  }, [state?.phase, state?.currentRound]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[twentyQuestionsPalette.dark, twentyQuestionsPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>20 Questions</Text>
          <Text style={styles.body}>{error ?? 'Getting the deck ready...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: TwentyQuestionsGameState) => TwentyQuestionsGameState) => {
    setState(current => (current ? update(current) : current));
  };

  return (
    <LinearGradient colors={[twentyQuestionsPalette.dark, '#021716']} style={styles.fill}>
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
          {view.phase === 'HANDOFF' && <Handoff view={view} onReady={() => act(confirmHandoff)} />}
          {view.phase === 'PICK' && <Pick view={view} onPick={id => act(current => pickSecret(current, id))} />}
          {view.phase === 'QUESTION' && (
            <Questions
              view={view}
              onAnswer={answer => act(current => answerQuestion(current, answer))}
              onGuess={() => act(requestGuess)}
            />
          )}
          {view.phase === 'GUESS' && (
            <Guess
              view={view}
              onYes={() => act(acceptGuess)}
              onNo={() => act(rejectGuess)}
            />
          )}
          {view.phase === 'FINAL_GUESS' && (
            <FinalGuess
              view={view}
              onYes={() => act(acceptGuess)}
              onNo={() => act(missFinalGuess)}
            />
          )}
          {view.phase === 'REVEAL' && <Reveal view={view} onNext={() => act(nextRound)} />}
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

function Handoff({ view, onReady }: { view: TwentyQuestionsPublicView; onReady: () => void }) {
  return (
    <View style={styles.block}>
      <Text style={styles.kicker}>PASS THE PHONE TO</Text>
      <Text style={styles.hero}>{view.keeper.name}</Text>
      <Text style={styles.body}>
        {view.keeper.name} picks the secret. Everyone else looks away until the questions start.
      </Text>
      <Pressable style={styles.primary} onPress={onReady}>
        <Text style={styles.primaryText}>I&apos;m the keeper</Text>
      </Pressable>
    </View>
  );
}

function Pick({ view, onPick }: { view: TwentyQuestionsPublicView; onPick: (id: string) => void }) {
  return (
    <View>
      <Text style={styles.kicker}>{view.keeper.name}, pick a secret</Text>
      <Text style={styles.body}>Choose a card you can answer yes or no about. The others will not see it.</Text>
      {view.options.map(option => (
        <Pressable key={option.id} style={styles.card} onPress={() => onPick(option.id)}>
          <Text style={styles.cardLabel}>{categoryLabel(option.category)}</Text>
          <Text style={styles.cardTitle}>{option.text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Questions({
  view,
  onAnswer,
  onGuess
}: {
  view: TwentyQuestionsPublicView;
  onAnswer: (answer: 'YES' | 'NO') => void;
  onGuess: () => void;
}) {
  const low = view.timerRemaining <= 15;
  return (
    <View>
      <Text style={styles.kicker}>Keeper · {view.keeper.name}</Text>
      <Text style={[styles.timer, low && styles.timerLow]}>{formatTimer(view.timerRemaining)}</Text>
      <Text style={styles.asked}>
        Question {Math.min(view.asked + 1, view.questionLimit)} / {view.questionLimit}
      </Text>
      <Text style={styles.body}>Ask out loud. {view.keeper.name} taps the answer. Yes {view.yesCount} · No {view.noCount}</Text>
      <Pressable style={[styles.primary, styles.yes]} onPress={() => onAnswer('YES')}>
        <Text style={styles.primaryText}>Yes</Text>
      </Pressable>
      <Pressable style={[styles.primary, styles.no]} onPress={() => onAnswer('NO')}>
        <Text style={styles.primaryText}>No</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onGuess}>
        <Text style={styles.secondaryText}>Lock in a guess</Text>
      </Pressable>
    </View>
  );
}

function Guess({
  view,
  onYes,
  onNo
}: {
  view: TwentyQuestionsPublicView;
  onYes: () => void;
  onNo: () => void;
}) {
  return (
    <View style={styles.block}>
      <Text style={styles.kicker}>Timer paused · {formatTimer(view.timerRemaining)}</Text>
      <Text style={styles.heroSmall}>Did they name it?</Text>
      <Text style={styles.body}>A wrong guess uses one of the {view.questionLimit}. Asked so far: {view.asked}.</Text>
      <Pressable style={[styles.primary, styles.yes]} onPress={onYes}>
        <Text style={styles.primaryText}>They got it</Text>
      </Pressable>
      <Pressable style={[styles.primary, styles.no]} onPress={onNo}>
        <Text style={styles.primaryText}>Not yet</Text>
      </Pressable>
    </View>
  );
}

function FinalGuess({
  view,
  onYes,
  onNo
}: {
  view: TwentyQuestionsPublicView;
  onYes: () => void;
  onNo: () => void;
}) {
  const reason = view.timerRemaining === 0 ? 'Time is up.' : 'That was question 20.';
  return (
    <View style={styles.block}>
      <Text style={styles.kicker}>Last guess</Text>
      <Text style={styles.heroSmall}>{reason}</Text>
      <Text style={styles.body}>One guess from the room. {view.keeper.name} says if it is the secret.</Text>
      <Pressable style={[styles.primary, styles.yes]} onPress={onYes}>
        <Text style={styles.primaryText}>They got it</Text>
      </Pressable>
      <Pressable style={[styles.primary, styles.no]} onPress={onNo}>
        <Text style={styles.primaryText}>Nobody got it</Text>
      </Pressable>
    </View>
  );
}

function Reveal({ view, onNext }: { view: TwentyQuestionsPublicView; onNext: () => void }) {
  const last = view.currentRound >= view.totalRounds;
  return (
    <View>
      <Text style={styles.kicker}>{view.solved ? 'Solved' : 'Stumped'}</Text>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>{view.secret ? categoryLabel(view.secret.category) : 'Secret'}</Text>
        <Text style={styles.cardTitle}>{view.secret?.text}</Text>
      </View>
      <Text style={styles.body}>
        {view.solved
          ? `${view.guesserNames.join(', ')} ${view.guesserNames.length === 1 ? 'scores' : 'score'}.`
          : `${view.keeper.name} stumped the room and scores 2.`}
      </Text>
      <ScoreList view={view} />
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See the winner' : 'Next keeper'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: TwentyQuestionsPublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const names = view.winners.map(winner => winner.name);
  const headline = !view.anyoneScored
    ? 'Nobody scored.'
    : names.length > 1
      ? `${names.join(' & ')} share the crown.`
      : `${names[0]} takes the crown.`;
  return (
    <View>
      <Text style={styles.kicker}>20 QUESTIONS</Text>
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

function ScoreList({ view }: { view: TwentyQuestionsPublicView }) {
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
  round: { color: twentyQuestionsPalette.gold, fontWeight: '700' },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center'
  },
  block: { paddingTop: theme.spacing.lg },
  kicker: {
    color: twentyQuestionsPalette.gold,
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
  timer: {
    color: '#FFFFFF',
    fontSize: 64,
    fontWeight: '800',
    textAlign: 'center'
  },
  timerLow: { color: twentyQuestionsPalette.no },
  asked: {
    color: twentyQuestionsPalette.gold,
    textAlign: 'center',
    fontWeight: '800',
    marginBottom: theme.spacing.md
  },
  body: {
    ...theme.typography.body,
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    marginBottom: theme.spacing.lg
  },
  card: {
    backgroundColor: twentyQuestionsPalette.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    width: '100%',
    alignSelf: 'stretch'
  },
  cardLabel: {
    color: twentyQuestionsPalette.gold,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center'
  },
  cardTitle: {
    ...theme.typography.h2,
    color: '#FFFFFF',
    textAlign: 'center'
  },
  primary: {
    backgroundColor: twentyQuestionsPalette.deep,
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginBottom: theme.spacing.md
  },
  yes: { backgroundColor: '#0E7A57' },
  no: { backgroundColor: '#9D2348' },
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
  scoreValue: { color: twentyQuestionsPalette.gold, fontWeight: '800' }
});
