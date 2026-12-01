import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  beginVoting,
  castJudgment,
  castVote,
  confirmHandoff,
  continueFromSplit,
  createGame,
  finishDefense,
  nextRound,
  publicView,
  resetGame
} from './HotTakesEngine';
import { HotTakesConfig, HotTakesGameState, HotTakesHeat, HotTakesPublicView } from './HotTakesTypes';
import { HEATS, MAX_ROUNDS, MIN_ROUNDS } from './HotTakesUtils';
import { hotTakesPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): HotTakesConfig | null {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const heats = JSON.parse(readParam(params.heats)) as HotTakesHeat[];
    const rounds = Number(readParam(params.rounds));
    if (!Array.isArray(players) || !Array.isArray(heats)) {
      return null;
    }
    if (heats.some(heat => !HEATS.includes(heat))) {
      return null;
    }
    if (!Number.isInteger(rounds) || rounds < MIN_ROUNDS || rounds > MAX_ROUNDS) {
      return null;
    }
    return { players, heats, totalRounds: rounds };
  } catch {
    return null;
  }
}

export default function HotTakesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(
    () => parseConfig(params),
    [params.players, params.heats, params.rounds]
  );
  const [state, setState] = useState<HotTakesGameState | null>(null);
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
      setError(caught instanceof Error ? caught.message : 'Could not start Hot Takes.');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[hotTakesPalette.dark, hotTakesPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Hot Takes</Text>
          <Text style={styles.body}>{error ?? 'Getting the room ready...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: HotTakesGameState) => HotTakesGameState) => {
    setState(current => (current ? update(current) : current));
  };

  return (
    <LinearGradient colors={[hotTakesPalette.dark, '#120306']} style={styles.fill}>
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
          {view.phase === 'REVEAL' && (
            <Reveal view={view} onVote={() => act(beginVoting)} />
          )}
          {(view.phase === 'VOTE_HANDOFF' || view.phase === 'DEFEND_HANDOFF' || view.phase === 'JUDGE_HANDOFF') && (
            <Handoff view={view} onReady={() => act(confirmHandoff)} />
          )}
          {view.phase === 'VOTE' && (
            <Vote view={view} onSide={side => act(current => castVote(current, side))} />
          )}
          {view.phase === 'SPLIT' && (
            <Split view={view} onContinue={() => act(continueFromSplit)} />
          )}
          {view.phase === 'DEFEND' && (
            <Defend view={view} onDone={() => act(finishDefense)} />
          )}
          {view.phase === 'JUDGE' && (
            <Judge
              view={view}
              onVerdict={convinced => act(current => castJudgment(current, convinced))}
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
        <ExitModal visible={exitOpen} onCancel={() => setExitOpen(false)} onConfirm={leave} />
      </SafeAreaView>
    </LinearGradient>
  );
}

function Reveal({ view, onVote }: { view: HotTakesPublicView; onVote: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>HOT TAKE</Text>
      <View style={styles.card}>
        <Text style={styles.take}>{view.take?.text}</Text>
      </View>
      <Text style={styles.body}>Read it out loud. Then everyone picks a side in private.</Text>
      <Pressable style={styles.primary} onPress={onVote}>
        <Text style={styles.primaryText}>Lock in your sides</Text>
      </Pressable>
    </View>
  );
}

function Handoff({ view, onReady }: { view: HotTakesPublicView; onReady: () => void }) {
  const name = view.activePlayer?.name ?? 'the next player';
  const hint = view.phase === 'DEFEND_HANDOFF'
    ? `${name} has to defend the ${view.minoritySide === 'AGREE' ? 'agree' : 'disagree'} side.`
    : view.phase === 'JUDGE_HANDOFF'
      ? `${name} decides whether that defense landed. Keep the vote private.`
      : `Only ${name} should see the next screen. Their vote stays hidden.`;
  return (
    <View style={styles.handoff}>
      <Text style={styles.kicker}>PASS THE PHONE TO</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>{hint}</Text>
      <Pressable style={styles.primary} onPress={onReady}>
        <Text style={styles.primaryText}>Ready</Text>
      </Pressable>
    </View>
  );
}

function Vote({ view, onSide }: { view: HotTakesPublicView; onSide: (side: 'AGREE' | 'DISAGREE') => void }) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, pick a side</Text>
      <View style={styles.card}>
        <Text style={styles.take}>{view.take?.text}</Text>
      </View>
      <Text style={styles.body}>Nobody sees this until the whole room has voted.</Text>
      <Pressable style={[styles.primary, styles.agree]} onPress={() => onSide('AGREE')}>
        <Text style={styles.primaryText}>Agree</Text>
      </Pressable>
      <Pressable style={[styles.primary, styles.disagree]} onPress={() => onSide('DISAGREE')}>
        <Text style={styles.primaryText}>Disagree</Text>
      </Pressable>
    </View>
  );
}

function Split({ view, onContinue }: { view: HotTakesPublicView; onContinue: () => void }) {
  const minority = view.defenderNames.join(', ');
  const headline = view.split === 'MINORITY'
    ? `${minority} ${view.defenderNames.length === 1 ? 'is' : 'are'} in the minority.`
    : view.split === 'DEADLOCK'
      ? 'Dead even. Nobody is the minority.'
      : 'The room agrees. Nobody has to defend it.';
  const detail = view.split === 'MINORITY'
    ? `They have to defend why they ${view.minoritySide === 'AGREE' ? 'agree' : 'disagree'}.`
    : 'Move on to the next take.';
  return (
    <View>
      <Text style={styles.kicker}>THE SPLIT</Text>
      <Text style={styles.heroSmall}>{headline}</Text>
      <Text style={styles.body}>{detail}</Text>
      <SideList label="Agree" names={view.agreeNames ?? []} color={hotTakesPalette.agree} />
      <SideList label="Disagree" names={view.disagreeNames ?? []} color={hotTakesPalette.disagree} />
      <Pressable style={styles.primary} onPress={onContinue}>
        <Text style={styles.primaryText}>{view.split === 'MINORITY' ? 'Hand them the floor' : 'Next take'}</Text>
      </Pressable>
    </View>
  );
}

function Defend({ view, onDone }: { view: HotTakesPublicView; onDone: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, make your case</Text>
      <View style={styles.card}>
        <Text style={styles.take}>{view.take?.text}</Text>
      </View>
      <Text style={styles.body}>
        You {view.minoritySide === 'AGREE' ? 'agree' : 'disagree'}. Defend it out loud, then pass the phone on.
      </Text>
      <Pressable style={styles.primary} onPress={onDone}>
        <Text style={styles.primaryText}>I&apos;ve made my case</Text>
      </Pressable>
    </View>
  );
}

function Judge({
  view,
  onVerdict
}: {
  view: HotTakesPublicView;
  onVerdict: (convinced: boolean) => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, your call</Text>
      <Text style={styles.heroSmall}>Did the minority hold their ground?</Text>
      <Text style={styles.body}>
        {view.defenderNames.join(', ')} defended the {view.minoritySide === 'AGREE' ? 'agree' : 'disagree'} side.
      </Text>
      <Pressable style={[styles.primary, styles.agree]} onPress={() => onVerdict(true)}>
        <Text style={styles.primaryText}>Convinced</Text>
      </Pressable>
      <Pressable style={[styles.primary, styles.disagree]} onPress={() => onVerdict(false)}>
        <Text style={styles.primaryText}>Not convinced</Text>
      </Pressable>
    </View>
  );
}

function RoundResult({ view, onNext }: { view: HotTakesPublicView; onNext: () => void }) {
  const last = view.currentRound >= view.totalRounds;
  let headline = 'No defense this round.';
  if (view.split === 'MINORITY') {
    headline = view.defenseLanded
      ? 'The defense landed. The minority scores.'
      : 'The room was not convinced.';
  } else if (view.split === 'DEADLOCK') {
    headline = 'A tie. Nobody defended, nobody scored.';
  } else if (view.split === 'UNANIMOUS') {
    headline = 'Unanimous. The take needed no defense.';
  }
  return (
    <View>
      <Text style={styles.kicker}>ROUND {view.currentRound}</Text>
      <Text style={styles.heroSmall}>{headline}</Text>
      {view.pointsAwarded.length > 0 && (
        <Text style={styles.body}>Point to {view.pointsAwarded.join(', ')}.</Text>
      )}
      <ScoreList view={view} />
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See the winner' : 'Next take'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: HotTakesPublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const names = view.winners.map(winner => winner.name);
  const headline = !view.anyoneScored
    ? 'Nobody convinced the room.'
    : names.length > 1
      ? `${names.join(' & ')} share the crown.`
      : `${names[0]} takes the crown.`;
  return (
    <View>
      <Text style={styles.kicker}>HOT TAKES</Text>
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

function SideList({ label, names, color }: { label: string; names: string[]; color: string }) {
  return (
    <View style={styles.side}>
      <Text style={[styles.sideLabel, { color }]}>{label} · {names.length}</Text>
      <Text style={styles.sideNames}>{names.length > 0 ? names.join(', ') : 'Nobody'}</Text>
    </View>
  );
}

function ScoreList({ view }: { view: HotTakesPublicView }) {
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
  back: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  round: {
    color: hotTakesPalette.gold,
    fontWeight: '700'
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center'
  },
  kicker: {
    color: hotTakesPalette.gold,
    fontWeight: '800',
    letterSpacing: 1.4,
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
  card: {
    backgroundColor: hotTakesPalette.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    width: '100%',
    alignSelf: 'stretch'
  },
  take: {
    ...theme.typography.h2,
    color: '#FFFFFF',
    textAlign: 'center'
  },
  body: {
    ...theme.typography.body,
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    marginBottom: theme.spacing.lg
  },
  handoff: {
    paddingTop: theme.spacing.xl
  },
  primary: {
    backgroundColor: hotTakesPalette.deep,
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginBottom: theme.spacing.md
  },
  agree: {
    backgroundColor: '#0E7A57'
  },
  disagree: {
    backgroundColor: '#9D2348'
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18
  },
  secondary: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  secondaryText: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  side: {
    marginBottom: theme.spacing.md
  },
  sideLabel: {
    fontWeight: '800',
    marginBottom: 4
  },
  sideNames: {
    color: '#FFFFFF',
    fontSize: 16
  },
  scoreRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6
  },
  scoreName: {
    color: '#FFFFFF',
    fontWeight: '700',
    flexShrink: 1,
    paddingRight: 12
  },
  scoreValue: {
    color: hotTakesPalette.gold,
    fontWeight: '800'
  }
});
