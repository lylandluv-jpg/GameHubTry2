import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  advance,
  beginAnswers,
  confirmPass,
  createGame,
  lockAnswer,
  publicView,
  resetGame
} from './ScatterEngine';
import { ScatterConfig, ScatterGameState, ScatterPublicView } from './ScatterTypes';
import { MAX_ROUNDS, MIN_ROUNDS, SCATTER_SECONDS } from './ScatterUtils';
import { scatterPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): ScatterConfig | null {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const rounds = Number(readParam(params.rounds));
    if (!Array.isArray(players) || !Number.isInteger(rounds) || rounds < MIN_ROUNDS || rounds > MAX_ROUNDS) {
      return null;
    }
    return { players, totalRounds: rounds };
  } catch {
    return null;
  }
}

const outcomeLabel = {
  unique: 'Unique · point',
  duplicate: 'Duplicate · drink',
  invalid: 'Off the letter · drink'
};

export default function ScatterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.rounds]);
  const [state, setState] = useState<ScatterGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [left, setLeft] = useState(SCATTER_SECONDS);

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
      setError(caught instanceof Error ? caught.message : 'Could not start Spicy Scattergories');
    }
  }, [config]);

  useEffect(() => {
    if (!state || state.phase !== 'CARD') {
      return;
    }
    setLeft(SCATTER_SECONDS);
    let remaining = SCATTER_SECONDS;
    const id = setInterval(() => {
      remaining -= 1;
      setLeft(remaining);
      if (remaining <= 0) {
        clearInterval(id);
        setState(current => (current && current.phase === 'CARD' ? beginAnswers(current) : current));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [state?.phase, state?.currentRound]);

  useEffect(() => {
    setDraft('');
  }, [state?.answerIndex, state?.currentRound, state?.phase]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[scatterPalette.dark, scatterPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Spicy Scattergories</Text>
          <Text style={styles.body}>{error ?? 'Loading...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}><Text style={styles.primaryText}>Back</Text></Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: ScatterGameState) => ScatterGameState) => {
    try {
      setMessage(null);
      setState(update(state));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[scatterPalette.dark, '#431407']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}><Text style={styles.back}>Main menu</Text></Pressable>
          <Text style={styles.round}>{view.phase === 'GAME_OVER' ? 'Recap' : `Round ${view.currentRound} / ${view.totalRounds}`}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {view.phase === 'CARD' && view.letter && view.category && (
            <Card letter={view.letter} category={view.category} left={left} onReady={() => act(beginAnswers)} />
          )}
          {view.phase === 'COVER' && view.thinkerName && (
            <Cover name={view.thinkerName} onReady={() => act(confirmPass)} />
          )}
          {view.phase === 'ANSWER' && view.thinkerName && view.letter && view.category && (
            <Answer
              name={view.thinkerName}
              letter={view.letter}
              category={view.category}
              draft={draft}
              message={message}
              onChange={setDraft}
              onLock={() => act(current => lockAnswer(current, draft))}
            />
          )}
          {view.phase === 'SCORE' && (
            <Score view={view} last={view.currentRound >= view.totalRounds} onNext={() => act(advance)} />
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

function Card({ letter, category, left, onReady }: { letter: string; category: string; left: number; onReady: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>LETTER {letter}</Text>
      <Text style={styles.count}>{Math.max(left, 0)}</Text>
      <Text style={styles.hero}>{category}</Text>
      <Text style={styles.body}>Think now. You will type in private when the clock ends. Unique answers score. Duplicates drink.</Text>
      <Pressable style={styles.primary} onPress={onReady}><Text style={styles.primaryText}>Time. Enter answers</Text></Pressable>
    </View>
  );
}

function Cover({ name, onReady }: { name: string; onReady: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>PASS THE PHONE</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>Hide the last answer before you type yours.</Text>
      <Pressable style={styles.primary} onPress={onReady}><Text style={styles.primaryText}>I&apos;m {name}</Text></Pressable>
    </View>
  );
}

function Answer({
  name,
  letter,
  category,
  draft,
  message,
  onChange,
  onLock
}: {
  name: string;
  letter: string;
  category: string;
  draft: string;
  message: string | null;
  onChange: (value: string) => void;
  onLock: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{name} · {letter}</Text>
      <Text style={styles.hero}>{category}</Text>
      <TextInput
        value={draft}
        onChangeText={onChange}
        placeholder={`Starts with ${letter}`}
        placeholderTextColor="rgba(255,255,255,0.45)"
        style={styles.input}
        autoCapitalize="words"
        returnKeyType="done"
        onSubmitEditing={onLock}
      />
      {message && <Text style={styles.message}>{message}</Text>}
      <Pressable style={styles.primary} onPress={onLock}><Text style={styles.primaryText}>Lock answer</Text></Pressable>
    </View>
  );
}

function Score({ view, last, onNext }: { view: ScatterPublicView; last: boolean; onNext: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>{view.letter} · {view.category}</Text>
      <Text style={styles.hero}>The room&apos;s answers</Text>
      <View style={styles.card}>
        {view.rows.map(row => (
          <Text key={row.name} style={styles.logLine}>{row.name}: {row.answer} — {outcomeLabel[row.outcome]}</Text>
        ))}
      </View>
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See recap' : 'Next letter'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({ view, onAgain, onMenu }: { view: ScatterPublicView; onAgain: () => void; onMenu: () => void }) {
  const ranked = [...view.seats].sort((a, b) => b.points - a.points || a.drinks - b.drinks);
  return (
    <View>
      <Text style={styles.kicker}>SPICY SCATTERGORIES</Text>
      <Text style={styles.hero}>{ranked[0]?.name} had the weirdest unique answers</Text>
      <View style={styles.card}>
        {ranked.map(seat => (
          <Text key={seat.id} style={styles.logLine}>{seat.name} · {seat.points} unique · {seat.drinks} drinks</Text>
        ))}
      </View>
      <Pressable style={styles.primary} onPress={onAgain}><Text style={styles.primaryText}>Play again</Text></Pressable>
      <Pressable style={styles.ghost} onPress={onMenu}><Text style={styles.ghostText}>Main menu</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', padding: theme.spacing.lg },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm },
  back: { color: '#FFFFFF', fontWeight: '700' },
  round: { color: scatterPalette.gold, fontWeight: '800' },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: '#FFFFFF', marginBottom: theme.spacing.md },
  kicker: { color: scatterPalette.gold, fontWeight: '800', letterSpacing: 1, marginBottom: theme.spacing.sm },
  count: { color: '#FFFFFF', fontSize: 72, fontWeight: '800', lineHeight: 80 },
  hero: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', lineHeight: 34, marginBottom: theme.spacing.md },
  body: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 24, marginBottom: theme.spacing.lg },
  message: { color: '#FDBA74', fontWeight: '700', marginBottom: theme.spacing.md },
  input: { color: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: theme.borderRadius.md, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.md, fontSize: 18, marginBottom: theme.spacing.md },
  primary: { backgroundColor: '#FFFFFF', borderRadius: theme.borderRadius.md, paddingVertical: theme.spacing.md, alignItems: 'center', marginTop: theme.spacing.sm },
  primaryText: { color: scatterPalette.ink, fontWeight: '800', fontSize: 16 },
  ghost: { alignItems: 'center', paddingVertical: theme.spacing.md },
  ghostText: { color: 'rgba(255,255,255,0.75)', fontWeight: '700' },
  card: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: theme.borderRadius.lg, padding: theme.spacing.lg, marginBottom: theme.spacing.md },
  logLine: { color: 'rgba(255,255,255,0.85)', lineHeight: 22, marginBottom: theme.spacing.sm }
});
