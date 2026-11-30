import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  acceptChallenge,
  assignChallenge,
  createGame,
  finishChallenge,
  getCurrentPlayer,
  getGameProgress,
  resetGame,
  resolveMismatch,
  revealTile
} from './MatchingTilesEngine';
import {
  ChallengeDifficulty,
  MatchingTilesConfig,
  MatchingTilesState
} from './MatchingTilesTypes';
import { DIFFICULTIES, MISMATCH_DELAY_MS } from './MatchingTilesUtils';
import { FeedbackCue, playCue } from './feedback';
import { matchingPalette } from './palette';
import ChallengeModal from './components/ChallengeModal';
import PlayerTurnIndicator from './components/PlayerTurnIndicator';
import TileGrid from './components/TileGrid';
import WinnerScreen from './components/WinnerScreen';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: {
  players?: string | string[];
  pairCount?: string | string[];
  difficulties?: string | string[];
}): MatchingTilesConfig | null {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const pairCount = Number(readParam(params.pairCount));
    const difficulties = JSON.parse(readParam(params.difficulties)) as ChallengeDifficulty[];
    if (!Array.isArray(players) || !Array.isArray(difficulties)) {
      return null;
    }
    if (difficulties.some(difficulty => !DIFFICULTIES.includes(difficulty))) {
      return null;
    }
    return { players, pairCount, difficulties };
  } catch {
    return null;
  }
}

export default function MatchingTilesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    players?: string;
    pairCount?: string;
    difficulties?: string;
  }>();
  const config = useMemo(
    () => parseConfig(params),
    [params.players, params.pairCount, params.difficulties]
  );
  const [state, setState] = useState<MatchingTilesState | null>(() => {
    if (!config) {
      return null;
    }
    try {
      return createGame(config);
    } catch {
      return null;
    }
  });
  const [soundOn, setSoundOn] = useState(true);
  const [choosingAssignee, setChoosingAssignee] = useState(false);
  const stateRef = useRef<MatchingTilesState | null>(state);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const commit = (next: MatchingTilesState, cue?: FeedbackCue) => {
    stateRef.current = next;
    if (cue) {
      playCue(cue, soundRef.current);
    }
    setState(next);
  };

  useEffect(() => {
    if (!state || state.phase !== 'CHECKING_MATCH') {
      return;
    }
    const timer = setTimeout(() => {
      const current = stateRef.current;
      if (!current) {
        return;
      }
      const next = resolveMismatch(current);
      if (next === current) {
        return;
      }
      stateRef.current = next;
      setState(next);
    }, MISMATCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state?.phase, state?.secondTileId]);

  useEffect(() => {
    if (state && state.phase !== 'CHALLENGE_SELECTION') {
      setChoosingAssignee(false);
    }
  }, [state?.phase]);

  if (!state) {
    return (
      <LinearGradient colors={[matchingPalette.dark, matchingPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.fallback}>
          <Text style={styles.fallbackTitle}>Setup required</Text>
          <Text style={styles.fallbackBody}>Add at least two players before starting.</Text>
          <Pressable style={styles.primary} onPress={() => router.replace('/matching-tiles-setup' as never)}>
            <Text style={styles.primaryText}>GO TO SETUP</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const current = getCurrentPlayer(state);
  const progress = getGameProgress(state);
  const challengeOpen = state.phase === 'CHALLENGE_SELECTION'
    || state.phase === 'CHALLENGE_ASSIGNED'
    || state.phase === 'CHALLENGE_ACTIVE';

  const onTilePress = (tileId: string) => {
    const prev = stateRef.current;
    if (!prev) {
      return;
    }
    const next = revealTile(prev, tileId);
    if (next === prev) {
      return;
    }
    const cue: FeedbackCue = next.phase === 'CHALLENGE_SELECTION'
      ? 'challenge'
      : next.phase === 'CHECKING_MATCH'
        ? 'mismatch'
        : 'flip';
    commit(next, cue);
  };

  const finish = () => {
    const prev = stateRef.current;
    if (!prev) {
      return;
    }
    const next = finishChallenge(prev);
    if (next === prev) {
      return;
    }
    commit(next, next.phase === 'GAME_OVER' ? 'win' : undefined);
  };

  return (
    <LinearGradient colors={[matchingPalette.dark, matchingPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.header}>
          <Pressable onPress={() => router.replace('/dashboard' as never)}>
            <Text style={styles.back}>Menu</Text>
          </Pressable>
          <Pressable
            onPress={() => setSoundOn(value => !value)}
            style={[styles.sound, soundOn && styles.soundOn]}
          >
            <Text style={[styles.soundText, soundOn && styles.soundTextOn]}>
              {soundOn ? 'Sound on' : 'Sound off'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.turnBlock}>
          <Text style={styles.turnLabel}>Current turn</Text>
          <Text style={styles.turnName}>{current.name}</Text>
          <PlayerTurnIndicator players={state.players} currentPlayerId={current.id} />
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>
              {progress.matchesFound} / {progress.totalPairs} pairs
            </Text>
            <Text style={styles.progressText}>
              {progress.pairsRemaining} left
            </Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${Math.round(progress.percent * 100)}%` }]} />
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.board} showsVerticalScrollIndicator={false}>
          <TileGrid state={state} onPressTile={onTilePress} />
        </ScrollView>

        {challengeOpen && (
          <ChallengeModal
            state={state}
            choosingAssignee={choosingAssignee}
            onDoIt={() => {
              const prev = stateRef.current;
              if (!prev) {
                return;
              }
              const next = acceptChallenge(prev);
              if (next !== prev) {
                commit(next);
              }
            }}
            onStartAssign={() => setChoosingAssignee(true)}
            onCancelAssign={() => setChoosingAssignee(false)}
            onAssign={playerId => {
              const prev = stateRef.current;
              if (!prev) {
                return;
              }
              const next = assignChallenge(prev, playerId);
              if (next !== prev) {
                commit(next);
              }
            }}
            onAccept={() => {
              const prev = stateRef.current;
              if (!prev) {
                return;
              }
              const next = acceptChallenge(prev);
              if (next !== prev) {
                commit(next);
              }
            }}
            onDone={finish}
            onSkip={finish}
          />
        )}

        {state.phase === 'GAME_OVER' && (
          <WinnerScreen
            state={state}
            onPlayAgain={() => {
              const prev = stateRef.current;
              if (!prev) {
                return;
              }
              commit(resetGame(prev));
            }}
            onMainMenu={() => router.replace('/dashboard' as never)}
          />
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  back: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  sound: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  soundOn: {
    backgroundColor: matchingPalette.yellow,
    borderColor: matchingPalette.yellow
  },
  soundText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12
  },
  soundTextOn: {
    color: matchingPalette.ink
  },
  turnBlock: {
    paddingHorizontal: 16,
    paddingTop: 8
  },
  turnLabel: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  turnName: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8
  },
  progressRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  progressText: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  track: {
    marginTop: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden'
  },
  bar: {
    height: '100%',
    backgroundColor: matchingPalette.yellow
  },
  board: {
    padding: 16,
    paddingBottom: 32
  },
  fallback: {
    flex: 1,
    justifyContent: 'center',
    padding: 24
  },
  fallbackTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center'
  },
  fallbackBody: {
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginVertical: 12
  },
  primary: {
    backgroundColor: matchingPalette.yellow,
    borderRadius: 999,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryText: {
    color: matchingPalette.ink,
    fontWeight: '900'
  }
});
