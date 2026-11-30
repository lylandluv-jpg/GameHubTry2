import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import AnonymousRoastCard from './components/AnonymousRoastCard';
import ConfettiBurst from './components/ConfettiBurst';
import GuestOfHonorSelector from './components/GuestOfHonorSelector';
import Leaderboard from './components/Leaderboard';
import PlayerHandoff from './components/PlayerHandoff';
import RoastInputCard from './components/RoastInputCard';
import VoteResultCard from './components/VoteResultCard';
import VotingCard from './components/VotingCard';
import WinnerScreen from './components/WinnerScreen';
import { createGame, AnonymousRoastSession } from './engine/AnonymousRoastEngine';
import {
  DEFAULT_SCORING,
  RoastDifficulty,
  RoastGameConfig,
  RoastSnapshot,
  ROAST_DIFFICULTIES
} from './engine/RoastTypes';
import { playCue, RoastCue } from './feedback';
import { roastPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function readFlag(value: string | string[] | undefined, fallback: boolean): boolean {
  const raw = readParam(value);
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  return fallback;
}

function readNumber(value: string | string[] | undefined, fallback: number): number {
  const raw = readParam(value);
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseConfig(params: Record<string, string | string[] | undefined>): RoastGameConfig | null {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const difficulties = JSON.parse(readParam(params.difficulties)) as RoastDifficulty[];
    if (!Array.isArray(players) || !Array.isArray(difficulties)) {
      return null;
    }
    if (difficulties.some(difficulty => !ROAST_DIFFICULTIES.includes(difficulty))) {
      return null;
    }
    return {
      players,
      totalRounds: Number(readParam(params.totalRounds)),
      difficulties,
      characterLimit: Number(readParam(params.characterLimit)),
      allowSkip: readFlag(params.allowSkip, true),
      guestCanVote: readFlag(params.guestCanVote, false),
      guestCanSubmit: readFlag(params.guestCanSubmit, false),
      revealIdentities: readFlag(params.revealIdentities, true),
      scoring: {
        winnerPoints: readNumber(params.winnerPoints, DEFAULT_SCORING.winnerPoints),
        secondPoints: readNumber(params.secondPoints, DEFAULT_SCORING.secondPoints),
        participationPoints: readNumber(params.participationPoints, DEFAULT_SCORING.participationPoints)
      }
    };
  } catch {
    return null;
  }
}

export default function AnonymousRoastBattleScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(
    () => parseConfig(params),
    [
      params.players,
      params.totalRounds,
      params.difficulties,
      params.characterLimit,
      params.allowSkip,
      params.guestCanVote,
      params.guestCanSubmit,
      params.revealIdentities,
      params.winnerPoints,
      params.secondPoints,
      params.participationPoints
    ]
  );
  const [session] = useState<AnonymousRoastSession | null>(() => {
    if (!config) {
      return null;
    }
    try {
      return createGame(config);
    } catch {
      return null;
    }
  });
  const [tick, setTick] = useState(0);
  const [draft, setDraft] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [banner, setBanner] = useState<'secret' | 'vote' | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(readFlag(params.sound, true));
  const [hapticsOn, setHapticsOn] = useState(readFlag(params.haptics, true));
  const soundRef = useRef(soundOn);
  const hapticsRef = useRef(hapticsOn);
  soundRef.current = soundOn;
  hapticsRef.current = hapticsOn;

  const refresh = () => setTick(value => value + 1);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', () => {
      setTick(value => value + 1);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!banner) {
      return undefined;
    }
    const timer = setTimeout(() => setBanner(null), 1200);
    return () => clearTimeout(timer);
  }, [banner]);

  if (!session) {
    return (
      <LinearGradient colors={[roastPalette.dark, roastPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.missing}>
          <Text style={styles.missingText}>This roast could not be started.</Text>
          <Pressable style={styles.primary} onPress={() => router.replace('/dashboard' as never)}>
            <Text style={styles.primaryText}>MAIN MENU</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = session.snapshot();
  void tick;

  const cue = (kind: RoastCue) => {
    playCue(kind, { haptics: hapticsRef.current, sound: soundRef.current });
  };

  const run = (action: () => void, kind?: RoastCue) => {
    try {
      action();
      refresh();
      if (kind) {
        cue(kind);
      }
    } catch (error) {
      Alert.alert('Hold on', error instanceof Error ? error.message : 'Try that again.');
    }
  };

  const submit = () => {
    if (view.phase !== 'SUBMISSION') {
      return;
    }
    try {
      session.submitRoast(view.playerId, draft);
      setDraft('');
      setBanner('secret');
      refresh();
      cue('submit');
    } catch (error) {
      Alert.alert('Hold on', error instanceof Error ? error.message : 'Try that again.');
    }
  };

  const skip = () => {
    if (view.phase !== 'SUBMISSION') {
      return;
    }
    try {
      session.skipSubmission(view.playerId);
      setDraft('');
      setBanner('secret');
      refresh();
    } catch (error) {
      Alert.alert('Hold on', error instanceof Error ? error.message : 'Try that again.');
    }
  };

  const passVote = () => {
    if (view.phase !== 'VOTING') {
      return;
    }
    try {
      session.passVote(view.voterId);
      setSelectedId(null);
      setBanner('vote');
      refresh();
      cue('vote');
    } catch (error) {
      Alert.alert('Hold on', error instanceof Error ? error.message : 'Try that again.');
    }
  };

  const confirmVote = () => {
    if (view.phase !== 'VOTING' || !selectedId) {
      return;
    }
    try {
      session.submitVote(view.voterId, selectedId);
      setSelectedId(null);
      setBanner('vote');
      refresh();
      cue('vote');
    } catch (error) {
      Alert.alert('Hold on', error instanceof Error ? error.message : 'Try that again.');
    }
  };

  return (
    <LinearGradient colors={[roastPalette.dark, roastPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}>
            <Text style={styles.topAction}>Exit</Text>
          </Pressable>
          <View style={styles.toggles}>
            <Pressable onPress={() => setSoundOn(value => !value)}>
              <Text style={styles.topAction}>{soundOn ? 'Sound on' : 'Sound off'}</Text>
            </Pressable>
            <Pressable onPress={() => setHapticsOn(value => !value)}>
              <Text style={styles.topAction}>{hapticsOn ? 'Haptics on' : 'Haptics off'}</Text>
            </Pressable>
          </View>
        </View>
        {banner ? (
          <SecretBanner kind={banner} />
        ) : (
          <PhaseBody
            view={view}
            draft={draft}
            selectedId={selectedId}
            onDraft={setDraft}
            onSelect={setSelectedId}
            onSubmit={submit}
            onSkip={skip}
            onConfirmVote={confirmVote}
            onPassVote={passVote}
            onRun={run}
            onCue={cue}
            session={session}
          />
        )}
        <ExitModal
          visible={exitOpen}
          onCancel={() => setExitOpen(false)}
          onConfirm={() => {
            setExitOpen(false);
            router.replace('/dashboard' as never);
          }}
        />
      </SafeAreaView>
    </LinearGradient>
  );
}

function SecretBanner({ kind }: { kind: 'secret' | 'vote' }) {
  return (
    <View style={styles.banner}>
      <Text style={styles.bannerTitle}>{kind === 'secret' ? 'YOUR SECRET IS SAFE!' : 'VOTE LOCKED!'}</Text>
      <Text style={styles.bannerCopy}>
        {kind === 'secret'
          ? 'Pass the phone to the next player.'
          : 'Pass the phone to the next voter. Keep your pick to yourself.'}
      </Text>
    </View>
  );
}

interface PhaseBodyProps {
  view: RoastSnapshot;
  draft: string;
  selectedId: string | null;
  onDraft: (value: string) => void;
  onSelect: (id: string) => void;
  onSubmit: () => void;
  onSkip: () => void;
  onConfirmVote: () => void;
  onPassVote: () => void;
  onRun: (action: () => void, kind?: RoastCue) => void;
  onCue: (kind: RoastCue) => void;
  session: AnonymousRoastSession;
}

function PhaseBody({
  view,
  draft,
  selectedId,
  onDraft,
  onSelect,
  onSubmit,
  onSkip,
  onConfirmVote,
  onPassVote,
  onRun,
  onCue,
  session
}: PhaseBodyProps) {
  const router = useRouter();

  if (view.phase === 'ROUND_INTRO') {
    return (
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.kicker}>ROUND {view.round} / {view.totalRounds}</Text>
        <Text style={styles.title}>TONIGHT'S VICTIM</Text>
        <Text style={styles.victim}>{view.guestName}</Text>
        <Text style={styles.subtitle}>Get ready. Your friends have something to say!</Text>
        <GuestOfHonorSelector
          players={view.players}
          guestId={view.guestId}
          guestCanSubmit={view.guestCanSubmit}
          guestCanVote={view.guestCanVote}
          onSelect={playerId => onRun(() => session.selectGuestOfHonor(playerId))}
          onRandom={() => onRun(() => session.selectRandomGuestOfHonor())}
        />
        {view.standings.some(entry => entry.score > 0) ? (
          <View style={styles.standings}>
            {view.standings.map(entry => (
              <Text key={entry.name} style={styles.standing}>{entry.name} · {entry.score}</Text>
            ))}
          </View>
        ) : null}
        <Pressable style={styles.primary} onPress={() => onRun(() => session.beginRoasting(), 'reveal')}>
          <Text style={styles.primaryText}>LET THE ROASTING BEGIN</Text>
        </Pressable>
      </ScrollView>
    );
  }

  if (view.phase === 'SUBMISSION_HANDOFF') {
    return (
      <PlayerHandoff
        eyebrow="PASS THE PHONE TO"
        name={view.playerName}
        subtitle="Your roast. Your secret."
        detail={`Writer ${view.position} of ${view.totalSubmitters} · roasting ${view.guestName}`}
        buttonLabel="I'M READY"
        onReady={() => onRun(() => session.readyForSubmission())}
      />
    );
  }

  if (view.phase === 'SUBMISSION') {
    return (
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <RoastInputCard
          key={view.playerId}
          guestName={view.guestName}
          playerName={view.playerName}
          round={view.round}
          totalRounds={view.totalRounds}
          prompt={view.promptText}
          value={draft}
          limit={view.characterLimit}
          allowSkip={view.allowSkip}
          onChange={onDraft}
          onSubmit={onSubmit}
          onSkip={onSkip}
        />
      </ScrollView>
    );
  }

  if (view.phase === 'REVEAL_INTRO') {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>THE ROASTS ARE READY!</Text>
        <Text style={styles.subtitle}>
          {view.count === 0
            ? 'Everyone skipped. There is nothing to read.'
            : "Let's see how savage your friends really are."}
        </Text>
        {view.promptText ? <Text style={styles.prompt}>Prompt: {view.promptText}</Text> : null}
        <Pressable style={styles.primary} onPress={() => onRun(() => session.unleashRoasts(), 'reveal')}>
          <Text style={styles.primaryText}>{view.count === 0 ? 'SEE THE RESULTS' : 'UNLEASH THE ROASTS'}</Text>
        </Pressable>
      </View>
    );
  }

  if (view.phase === 'REVEAL') {
    return (
      <AnonymousRoastCard
        key={view.entry.anonymousId}
        entry={view.entry}
        index={view.index}
        total={view.total}
        heated={view.heated}
        onPrevious={() => onRun(() => {
          session.getPreviousAnonymousRoast();
        })}
        onNext={() => {
          if (view.heated) {
            onCue('savage');
          }
          onRun(() => {
            const next = session.getNextAnonymousRoast();
            if (!next) {
              session.startVotingPhase();
            }
          }, 'reveal');
        }}
      />
    );
  }

  if (view.phase === 'VOTING_HANDOFF') {
    return (
      <PlayerHandoff
        eyebrow="PASS THE PHONE TO"
        name={view.playerName}
        subtitle="Choose the funniest roast. Don't reveal your vote!"
        detail={`Voter ${view.position} of ${view.totalVoters}`}
        buttonLabel="CAST YOUR VOTE"
        onReady={() => onRun(() => session.readyToVote())}
      />
    );
  }

  if (view.phase === 'VOTING') {
    return (
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>WHO DELIVERED THE BEST ROAST?</Text>
        <Text style={styles.subtitle}>{view.voterName}, pick one. You cannot vote for yourself.</Text>
        {view.entries.length === 0 ? (
          <View>
            <Text style={styles.prompt}>There is no roast you are allowed to vote for.</Text>
            <Pressable
              style={styles.primary}
              onPress={onPassVote}
            >
              <Text style={styles.primaryText}>PASS THE PHONE</Text>
            </Pressable>
          </View>
        ) : (
          <View>
            {view.entries.map(entry => (
              <VotingCard
                key={entry.anonymousId}
                entry={entry}
                selected={selectedId === entry.anonymousId}
                onSelect={() => onSelect(entry.anonymousId)}
              />
            ))}
            <Pressable
              style={[styles.primary, !selectedId && styles.disabled]}
              onPress={onConfirmVote}
            >
              <Text style={styles.primaryText}>CONFIRM VOTE</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    );
  }

  if (view.phase === 'RESULTS') {
    const winnerLabel = view.winnerNames.length > 1 ? 'ROUND WINNERS' : 'ROUND WINNER';
    return (
      <View style={styles.fill}>
        {view.winnerNames.length > 0 ? <ConfettiBurst count={16} /> : null}
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.kicker}>ROUND {view.round} / {view.totalRounds}</Text>
          <Text style={styles.title}>{view.winnerNames.length > 0 ? winnerLabel : 'NO WINNING ROAST'}</Text>
          <Text style={styles.victim}>
            {view.winnerNames.length > 0 ? view.winnerNames.join(' & ') : 'Everyone passed'}
          </Text>
          <Text style={styles.subtitle}>Guest of honor: {view.guestName}</Text>
          {view.entries.map(entry => (
            <VoteResultCard
              key={entry.anonymousId}
              entry={entry}
              showAuthor={view.identitiesRevealed}
            />
          ))}
          <Leaderboard entries={view.leaderboard} />
          <Pressable
            style={styles.primary}
            onPress={() => onRun(() => session.nextRound(), 'win')}
          >
            <Text style={styles.primaryText}>
              {view.round >= view.totalRounds ? 'SEE THE CHAMPION' : 'NEXT ROUND'}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  return (
    <WinnerScreen
      winners={view.winners}
      leaderboard={view.leaderboard}
      guestHistory={view.guestHistory}
      onAgain={() => onRun(() => session.resetGame())}
      onMenu={() => router.replace('/dashboard' as never)}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm
  },
  toggles: {
    flexDirection: 'row',
    gap: theme.spacing.md
  },
  topAction: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  scroll: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg
  },
  kicker: {
    color: roastPalette.gold,
    fontWeight: '800',
    letterSpacing: 1,
    textAlign: 'center'
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: theme.spacing.sm
  },
  victim: {
    color: roastPalette.yellow,
    fontSize: 40,
    fontWeight: '900',
    textAlign: 'center',
    marginVertical: theme.spacing.md
  },
  subtitle: {
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    fontSize: 16,
    marginBottom: theme.spacing.lg
  },
  prompt: {
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: theme.spacing.lg
  },
  standings: {
    marginTop: theme.spacing.md
  },
  standing: {
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center'
  },
  primary: {
    marginTop: theme.spacing.lg,
    backgroundColor: roastPalette.yellow,
    borderRadius: 999,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg
  },
  primaryText: {
    color: roastPalette.ink,
    fontWeight: '900',
    fontSize: 16,
    textAlign: 'center'
  },
  disabled: {
    opacity: 0.45
  },
  banner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.lg
  },
  bannerTitle: {
    color: roastPalette.green,
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center'
  },
  bannerCopy: {
    color: '#FFFFFF',
    fontSize: 18,
    textAlign: 'center',
    marginTop: theme.spacing.md
  },
  missing: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg
  },
  missingText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center'
  }
});
