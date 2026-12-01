import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import { choose, confirmPass, createGame, nextRound, publicView, resetGame } from './ShowdownEngine';
import { ShowdownConfig, ShowdownGameState, ShowdownPublicView, LoveLanguage } from './ShowdownTypes';
import { LANGUAGE_LABEL, MAX_ROUNDS, MIN_ROUNDS } from './ShowdownUtils';
import { showdownPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): ShowdownConfig | null {
  const rounds = Number(readParam(params.rounds));
  const partnerA = readParam(params.partnerA);
  const partnerB = readParam(params.partnerB);
  if (!partnerA || !partnerB) {
    return null;
  }
  if (!Number.isInteger(rounds) || rounds < MIN_ROUNDS || rounds > MAX_ROUNDS) {
    return null;
  }
  return { partnerA, partnerB, totalRounds: rounds };
}

function languageList(languages: LoveLanguage[]): string {
  return languages.map(language => LANGUAGE_LABEL[language]).join(' and ');
}

export default function LoveLanguageShowdownScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(
    () => parseConfig(params),
    [params.partnerA, params.partnerB, params.rounds]
  );
  const [state, setState] = useState<ShowdownGameState | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start the showdown.');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[showdownPalette.dark, showdownPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Love Language Showdown</Text>
          <Text style={styles.body}>{error ?? 'Setting the scene...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: ShowdownGameState) => ShowdownGameState) => {
    try {
      setState(current => (current ? update(current) : current));
    } catch (caught) {
      Alert.alert('Try again', caught instanceof Error ? caught.message : 'That choice did not work.');
    }
  };

  return (
    <LinearGradient colors={[showdownPalette.dark, showdownPalette.ink]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}>
            <Text style={styles.back}>Main menu</Text>
          </Pressable>
          <Text style={styles.round}>
            {view.phase === 'SUMMARY' ? 'Results' : `Scenario ${view.currentRound} / ${view.totalRounds}`}
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {(view.phase === 'PASS_A' || view.phase === 'PASS_B') && (
            <PassCard view={view} onReady={() => act(confirmPass)} />
          )}
          {(view.phase === 'PICK_A' || view.phase === 'PICK_B') && (
            <PickCard view={view} onChoose={optionId => act(current => choose(current, optionId))} />
          )}
          {view.phase === 'COMPARE' && (
            <CompareCard view={view} onNext={() => act(nextRound)} />
          )}
          {view.phase === 'SUMMARY' && (
            <SummaryCard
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

function PassCard({ view, onReady }: { view: ShowdownPublicView; onReady: () => void }) {
  const name = view.activePartner ?? 'your partner';
  return (
    <View style={styles.block}>
      <Text style={styles.kicker}>PASS THE PHONE</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>
        {name} picks what they would want. The other partner looks away until the compare screen.
      </Text>
      <Pressable style={styles.primary} onPress={onReady}>
        <Text style={styles.primaryText}>I'm {name}</Text>
      </Pressable>
    </View>
  );
}

function PickCard({ view, onChoose }: { view: ShowdownPublicView; onChoose: (optionId: string) => void }) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePartner}, what would you want?</Text>
      <View style={styles.promptCard}>
        <Text style={styles.prompt}>{view.prompt}</Text>
      </View>
      {view.options.map(option => (
        <Pressable key={option.id} style={styles.option} onPress={() => onChoose(option.id)}>
          <Text style={styles.optionLabel}>{option.label}</Text>
          <Text style={styles.optionText}>{option.text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function CompareCard({ view, onNext }: { view: ShowdownPublicView; onNext: () => void }) {
  const last = view.currentRound >= view.totalRounds;
  return (
    <View>
      <Text style={styles.kicker}>{view.matched ? 'SAME WANT' : 'DIFFERENT WANTS'}</Text>
      <View style={styles.promptCard}>
        <Text style={styles.prompt}>{view.prompt}</Text>
      </View>
      <ChoiceCard name={view.partnerA} choice={view.partnerAChoice} />
      <ChoiceCard name={view.partnerB} choice={view.partnerBChoice} />
      <Text style={styles.body}>
        {view.matched
          ? 'You reached for the same thing. Say what that would look like this week.'
          : 'Say one sentence about why yours would help, then listen to theirs.'}
      </Text>
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See the showdown' : 'Next scenario'}</Text>
      </Pressable>
    </View>
  );
}

function ChoiceCard({
  name,
  choice
}: {
  name: string;
  choice: ShowdownPublicView['partnerAChoice'];
}) {
  return (
    <View style={styles.option}>
      <Text style={styles.optionLabel}>{name} · {choice?.label}</Text>
      <Text style={styles.optionText}>{choice?.text}</Text>
    </View>
  );
}

function SummaryCard({
  view,
  onAgain,
  onMenu
}: {
  view: ShowdownPublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const summary = view.summary;
  if (!summary) {
    return null;
  }
  return (
    <View>
      <Text style={styles.kicker}>THE SHOWDOWN</Text>
      <Text style={styles.heroSmall}>
        You wanted the same thing in {summary.matches} of {summary.rounds}.
      </Text>
      <View style={styles.option}>
        <Text style={styles.optionLabel}>{view.partnerA} reached for</Text>
        <Text style={styles.optionText}>{languageList(summary.topA)}</Text>
      </View>
      <View style={styles.option}>
        <Text style={styles.optionLabel}>{view.partnerB} reached for</Text>
        <Text style={styles.optionText}>{languageList(summary.topB)}</Text>
      </View>
      <Text style={styles.body}>Pick one scenario you remember and plan the version each of you actually wants.</Text>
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
  centered: { flex: 1, justifyContent: 'center', padding: theme.spacing.lg },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm
  },
  back: { color: '#FFFFFF', fontWeight: '700' },
  round: { color: showdownPalette.gold, fontWeight: '700' },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center'
  },
  block: { paddingTop: theme.spacing.lg },
  kicker: {
    color: showdownPalette.gold,
    fontWeight: '800',
    letterSpacing: 1.1,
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
    marginBottom: theme.spacing.lg
  },
  body: {
    ...theme.typography.body,
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    marginBottom: theme.spacing.lg
  },
  promptCard: {
    backgroundColor: showdownPalette.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  prompt: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', textAlign: 'center', lineHeight: 30 },
  option: {
    backgroundColor: showdownPalette.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm
  },
  optionLabel: { color: showdownPalette.gold, fontWeight: '800', marginBottom: 4 },
  optionText: { color: '#FFFFFF', fontSize: 16, lineHeight: 22, fontWeight: '600' },
  primary: {
    backgroundColor: showdownPalette.deep,
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.md,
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
  secondaryText: { color: '#FFFFFF', fontWeight: '700' }
});
