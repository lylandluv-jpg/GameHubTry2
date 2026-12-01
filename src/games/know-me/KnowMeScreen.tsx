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
  publicView,
  resetGame,
  submitAnswer,
  submitGuess
} from './KnowMeEngine';
import { KnowMeConfig, KnowMeGameState, KnowMeOption, KnowMePublicView } from './KnowMeTypes';
import { MAX_ROUNDS, MIN_ROUNDS } from './KnowMeUtils';
import { knowMePalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): KnowMeConfig | null {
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

export default function KnowMeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<KnowMeGameState | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start How Well Do You Know Me?');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[knowMePalette.dark, knowMePalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>How Well Do You Know Me?</Text>
          <Text style={styles.body}>{error ?? 'Shuffling questions...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: KnowMeGameState) => KnowMeGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[knowMePalette.dark, '#04110F']} style={styles.fill}>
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
          <Text style={styles.score}>
            Leader {view.standings[0]?.name ?? '—'} · {view.standings[0]?.score ?? 0}
          </Text>
          {view.phase === 'PREDICT_HANDOFF' && (
            <Handoff
              kicker="PASS THE PHONE TO"
              name={view.activePlayer?.name ?? 'the next player'}
              body={`${view.subjectName} is the subject and should look away. Guess ${view.guessNumber} of ${view.guessCount}. Other guesses stay hidden.`}
              action="I'm ready"
              onReady={() => act(confirmHandoff)}
            />
          )}
          {view.phase === 'PREDICT' && view.prompt && view.options && (
            <Choice
              kicker={`${view.activePlayer?.name}, predict ${view.subjectName}`}
              prompt={view.prompt}
              options={view.options}
              message={message}
              action="Lock guess"
              onPick={optionId => act(current => submitGuess(current, optionId))}
            />
          )}
          {view.phase === 'SUBJECT_HANDOFF' && (
            <Handoff
              kicker="PASS THE PHONE TO"
              name={view.subjectName}
              body="Everyone else looks away. You will lock the real answer. The guesses stay hidden until the reveal."
              action="Show my question"
              onReady={() => act(confirmHandoff)}
            />
          )}
          {view.phase === 'ANSWER' && view.prompt && view.options && (
            <Choice
              kicker={`${view.subjectName}, your real answer`}
              prompt={view.prompt}
              options={view.options}
              message={message}
              action="Lock answer"
              onPick={optionId => act(current => submitAnswer(current, optionId))}
            />
          )}
          {view.phase === 'REVEAL' && (
            <Reveal view={view} onNext={() => act(nextRound)} />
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

function Choice({
  kicker,
  prompt,
  options,
  message,
  action,
  onPick
}: {
  kicker: string;
  prompt: string;
  options: KnowMeOption[];
  message: string | null;
  action: string;
  onPick: (optionId: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <View>
      <Text style={styles.kicker}>{kicker}</Text>
      <View style={styles.card}>
        <Text style={styles.prompt}>{prompt}</Text>
      </View>
      {options.map(option => {
        const on = selected === option.id;
        return (
          <Pressable
            key={option.id}
            style={[styles.option, on && styles.optionOn]}
            onPress={() => setSelected(option.id)}
          >
            <Text style={[styles.optionText, on && styles.optionTextOn]}>{option.label}</Text>
          </Pressable>
        );
      })}
      {message ? <Text style={styles.error}>{message}</Text> : null}
      <Pressable
        style={[styles.primary, !selected && styles.primaryOff]}
        onPress={() => selected && onPick(selected)}
      >
        <Text style={styles.primaryText}>{action}</Text>
      </Pressable>
    </View>
  );
}

function Reveal({ view, onNext }: { view: KnowMePublicView; onNext: () => void }) {
  const last = view.currentRound >= view.totalRounds;
  const hits = view.hits ?? 0;
  return (
    <View>
      <Text style={styles.kicker}>About {view.subjectName}</Text>
      <View style={styles.card}>
        <Text style={styles.prompt}>{view.prompt}</Text>
        <Text style={styles.answer}>{view.answerLabel}</Text>
      </View>
      <Text style={styles.body}>
        {hits === 0
          ? 'Nobody matched the real answer.'
          : hits === 1
            ? `1 of ${view.guessCount} guesses matches.`
            : `${hits} of ${view.guessCount} guesses match.`}
      </Text>
      {view.guesses?.map(guess => (
        <View key={guess.playerName} style={[styles.row, guess.hit ? styles.hitRow : styles.missRow]}>
          <Text style={styles.rowText}>{guess.playerName}</Text>
          <Text style={styles.rowMeta}>{guess.hit ? 'Match' : 'Miss'} · {guess.label}</Text>
        </View>
      ))}
      <Text style={styles.section}>Scores</Text>
      {view.standings.map(standing => (
        <View key={standing.name} style={styles.row}>
          <Text style={styles.rowText}>{standing.name}</Text>
          <Text style={styles.rowMeta}>{standing.score} correct</Text>
        </View>
      ))}
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See the final board' : 'Next subject'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: KnowMePublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const top = view.standings[0]?.score ?? 0;
  const winners = view.standings.filter(standing => standing.score === top);
  const title = top === 0
    ? 'Nobody landed a match'
    : winners.length > 1
      ? `${winners.map(winner => winner.name).join(' & ')} know the room best`
      : `${winners[0].name} knows the room best`;
  return (
    <View>
      <Text style={styles.kicker}>Final</Text>
      <Text style={styles.hero}>{title}</Text>
      {view.standings.map((standing, index) => (
        <View key={standing.name} style={styles.row}>
          <Text style={styles.rowText}>{index + 1}. {standing.name}</Text>
          <Text style={styles.rowMeta}>{standing.score} correct</Text>
        </View>
      ))}
      <Text style={styles.section}>Round log</Text>
      {view.log?.map(entry => (
        <View key={`${entry.round}-${entry.subjectName}`} style={styles.row}>
          <Text style={styles.rowText}>{entry.subjectName}</Text>
          <Text style={styles.rowMeta}>{entry.answer} · {entry.hits}/{entry.guesses} matched</Text>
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
  round: { color: knowMePalette.gold, fontWeight: '800' },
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
    color: knowMePalette.gold,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: theme.spacing.sm
  },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  hero: {
    color: '#FFFFFF',
    fontSize: 34,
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
    backgroundColor: knowMePalette.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  prompt: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 30
  },
  answer: {
    color: knowMePalette.gold,
    fontSize: 20,
    fontWeight: '800',
    marginTop: theme.spacing.sm
  },
  option: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent'
  },
  optionOn: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF'
  },
  optionText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  optionTextOn: { color: knowMePalette.ink },
  section: {
    color: '#FFFFFF',
    fontWeight: '800',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm
  },
  row: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm
  },
  hitRow: { borderLeftWidth: 4, borderLeftColor: knowMePalette.hit },
  missRow: { borderLeftWidth: 4, borderLeftColor: knowMePalette.miss },
  rowText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  rowMeta: { color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  error: { color: knowMePalette.miss, fontWeight: '700', marginBottom: theme.spacing.sm },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  primaryOff: { opacity: 0.55 },
  primaryText: { color: knowMePalette.ink, fontWeight: '800', fontSize: 16 },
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
