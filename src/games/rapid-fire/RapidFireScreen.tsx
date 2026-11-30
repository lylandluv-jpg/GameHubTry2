import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import CountdownTimer from './components/CountdownTimer';
import PlayerHandoff from './components/PlayerHandoff';
import PromptCard from './components/PromptCard';
import ResultOverlay from './components/ResultOverlay';
import RoundComplete from './components/RoundComplete';
import WinnerScreen from './components/WinnerScreen';
import { playCue, RapidFireCue } from './feedback';
import { rapidPalette } from './palette';
import {
  claimAnswers,
  createGame,
  getCurrentPlayer,
  getLeaderboard,
  getWinners,
  markTimerComplete,
  nextPlayer,
  pauseGame,
  resetGame,
  resolveElimination,
  resumeGame,
  skipPrompt,
  startTurn,
  submitResult
} from './RapidFireEngine';
import { RapidFireTimerEngine } from './RapidFireTimerEngine';
import {
  RapidFireDifficulty,
  RapidFireGameState,
  RapidFireTimerOption
} from './RapidFireTypes';
import {
  DIFFICULTIES,
  displaySeconds,
  isTimerOption,
  RAPID_FIRE_RULES
} from './RapidFireUtils';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseFlag(value: string, fallback: boolean): boolean {
  if (value === '1' || value === 'true') {
    return true;
  }
  if (value === '0' || value === 'false') {
    return false;
  }
  return fallback;
}

function parseConfig(params: {
  players?: string | string[];
  rounds?: string | string[];
  difficulties?: string | string[];
  timer?: string | string[];
  noRepeats?: string | string[];
  doublePoints?: string | string[];
  suddenDeath?: string | string[];
  skipEnabled?: string | string[];
}) {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const difficulties = JSON.parse(readParam(params.difficulties)) as RapidFireDifficulty[];
    const rounds = Number(readParam(params.rounds));
    const timer = Number(readParam(params.timer));
    if (!Array.isArray(players) || !Array.isArray(difficulties) || !isTimerOption(timer)) {
      return null;
    }
    if (difficulties.some(difficulty => !DIFFICULTIES.includes(difficulty))) {
      return null;
    }
    return {
      players,
      totalRounds: rounds,
      difficulties,
      timerDuration: timer as RapidFireTimerOption,
      noRepeats: parseFlag(readParam(params.noRepeats), true),
      doublePoints: parseFlag(readParam(params.doublePoints), false),
      suddenDeath: parseFlag(readParam(params.suddenDeath), false),
      skipEnabled: parseFlag(readParam(params.skipEnabled), true)
    };
  } catch {
    return null;
  }
}

export default function RapidFireScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    players?: string;
    rounds?: string;
    difficulties?: string;
    timer?: string;
    noRepeats?: string;
    doublePoints?: string;
    suddenDeath?: string;
    skipEnabled?: string;
  }>();
  const config = useMemo(() => parseConfig(params), [
    params.players,
    params.rounds,
    params.difficulties,
    params.timer,
    params.noRepeats,
    params.doublePoints,
    params.suddenDeath,
    params.skipEnabled
  ]);
  const [state, setState] = useState<RapidFireGameState | null>(() => {
    if (!config) {
      return null;
    }
    try {
      return createGame(config);
    } catch {
      return null;
    }
  });
  const [remaining, setRemaining] = useState<number>(config?.timerDuration ?? 5);
  const [soundOn, setSoundOn] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const stateRef = useRef<RapidFireGameState | null>(state);
  const soundRef = useRef(soundOn);
  const timerRef = useRef<RapidFireTimerEngine | null>(null);
  const finishing = useRef(false);
  const lastSecond = useRef<number | null>(null);
  soundRef.current = soundOn;
  const flash = useSharedValue(0);

  const commit = (next: RapidFireGameState, cue?: RapidFireCue) => {
    stateRef.current = next;
    if (cue) {
      playCue(cue, soundRef.current);
    }
    setState(next);
  };

  const guard = (action: () => void) => {
    try {
      action();
    } catch {
      return;
    }
  };

  useEffect(() => {
    const current = stateRef.current;
    if (!current || current.gamePhase !== 'COUNTDOWN') {
      return;
    }
    finishing.current = false;
    lastSecond.current = null;
    setRemaining(current.timerDuration);
    const engine = new RapidFireTimerEngine({
      duration: current.timerDuration,
      onTick: (value) => {
        setRemaining(value);
        const shown = displaySeconds(value);
        if (lastSecond.current === null) {
          lastSecond.current = shown;
          return;
        }
        if (lastSecond.current === shown) {
          return;
        }
        lastSecond.current = shown;
        playCue(shown <= 1 ? 'warning' : 'tick', soundRef.current);
      },
      onComplete: () => {
        if (finishing.current) {
          return;
        }
        finishing.current = true;
        const live = stateRef.current;
        if (!live || live.gamePhase !== 'COUNTDOWN' || live.paused) {
          return;
        }
        guard(() => commit(markTimerComplete(live), 'fail'));
      }
    });
    timerRef.current = engine;
    if (!current.paused) {
      engine.start();
    }
    return () => {
      engine.stop();
      if (timerRef.current === engine) {
        timerRef.current = null;
      }
    };
  }, [state?.turnId, state?.gamePhase]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      const live = stateRef.current;
      if (!live || live.gamePhase !== 'COUNTDOWN' || live.paused) {
        return;
      }
      if (status === 'background' || status === 'inactive') {
        timerRef.current?.pause();
        guard(() => commit(pauseGame(live)));
      }
    });
    return () => subscription.remove();
  }, []);

  const shownSecond = displaySeconds(remaining);
  const urgent = state?.gamePhase === 'COUNTDOWN' && shownSecond <= 1 && remaining > 0;
  const successFlash = state?.gamePhase === 'ROUND_COMPLETE' && state.result === 'SUCCESS';

  useEffect(() => {
    if (urgent) {
      flash.value = withRepeat(withTiming(0.38, { duration: 160 }), -1, true);
      return;
    }
    if (successFlash) {
      flash.value = withSequence(withTiming(0.28, { duration: 120 }), withTiming(0, { duration: 420 }));
      return;
    }
    flash.value = withTiming(0, { duration: 180 });
  }, [flash, successFlash, urgent]);

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flash.value
  }));

  if (!state) {
    return (
      <LinearGradient colors={[rapidPalette.dark, rapidPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.fallback}>
          <Text style={styles.fallbackTitle}>Setup required</Text>
          <Text style={styles.fallbackBody}>Add at least two players before starting Rapid-Fire.</Text>
          <Pressable style={styles.primary} onPress={() => router.replace('/rapid-fire-challenge-setup' as never)}>
            <Text style={styles.primaryText}>GO TO SETUP</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const current = getCurrentPlayer(state);
  const resume = () => {
    const live = stateRef.current;
    if (!live?.paused) {
      return;
    }
    timerRef.current?.resume();
    commit(resumeGame(live));
  };

  return (
    <LinearGradient colors={[rapidPalette.dark, rapidPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.flash,
            flashStyle,
            { backgroundColor: successFlash ? rapidPalette.green : rapidPalette.red }
          ]}
        />
        {state.gamePhase !== 'HANDOFF' && state.gamePhase !== 'GAME_OVER' ? (
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.player}>{current.name}</Text>
              <Text style={styles.meta}>
                Round {state.currentRound}/{state.totalRounds} · {current.score} pts
              </Text>
            </View>
            <Pressable onPress={() => setSoundOn(value => !value)} style={styles.headerButton}>
              <Text style={styles.headerButtonText}>{soundOn ? 'Sound on' : 'Sound off'}</Text>
            </Pressable>
            <Pressable onPress={() => setHelpOpen(true)} style={styles.headerButton}>
              <Text style={styles.headerButtonText}>Rules</Text>
            </Pressable>
          </View>
        ) : null}

        {state.gamePhase === 'HANDOFF' ? (
          <PlayerHandoff
            name={current.name}
            onMenu={() => router.replace('/dashboard' as never)}
            onReady={() => guard(() => {
              const live = stateRef.current;
              if (!live) {
                return;
              }
              commit(startTurn(live), 'ready');
            })}
          />
        ) : null}

        {state.gamePhase === 'COUNTDOWN' && state.selectedPrompt ? (
          <ScrollView contentContainerStyle={styles.play} showsVerticalScrollIndicator={false}>
            <CountdownTimer duration={state.timerDuration} remaining={remaining} />
            <PromptCard
              key={state.selectedPrompt.id}
              text={state.selectedPrompt.text}
              category={state.selectedPrompt.category}
              doublePoints={state.doublePointsActive}
              urgent={urgent}
            />
            {state.paused ? (
              <View style={styles.paused}>
                <Text style={styles.pausedTitle}>Timer paused</Text>
                <Text style={styles.pausedBody}>It stays paused until the active player is back.</Text>
                <Pressable style={styles.primary} onPress={resume}>
                  <Text style={styles.primaryText}>I'M BACK — RESUME</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.actions}>
                <Pressable
                  style={styles.primary}
                  onPress={() => guard(() => {
                    const live = stateRef.current;
                    if (!live || finishing.current) {
                      return;
                    }
                    const next = claimAnswers(live);
                    finishing.current = true;
                    timerRef.current?.stop();
                    commit(next, 'ready');
                  })}
                >
                  <Text style={styles.primaryText}>GOT ALL 3!</Text>
                </Pressable>
                <Pressable
                  style={[styles.secondary, current.skipsRemaining <= 0 && styles.disabled]}
                  disabled={current.skipsRemaining <= 0}
                  onPress={() => guard(() => {
                    const live = stateRef.current;
                    if (!live || finishing.current) {
                      return;
                    }
                    const next = skipPrompt(live);
                    finishing.current = true;
                    timerRef.current?.stop();
                    commit(next, 'skip');
                  })}
                >
                  <Text style={styles.secondaryText}>
                    Skip ({current.skipsRemaining} left)
                  </Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        ) : null}

        {state.gamePhase === 'RESULT' && state.selectedPrompt ? (
          <ResultOverlay
            timerExpired={state.timerExpired}
            promptText={state.selectedPrompt.text}
            onValid={() => guard(() => {
              const live = stateRef.current;
              if (!live) {
                return;
              }
              commit(submitResult(live, 'SUCCESS'), 'success');
            })}
            onInvalid={() => guard(() => {
              const live = stateRef.current;
              if (!live) {
                return;
              }
              commit(submitResult(live, 'FAILED'), 'fail');
            })}
          />
        ) : null}

        {state.gamePhase === 'ROUND_COMPLETE' ? (
          <ScrollView contentContainerStyle={styles.scroll}>
            <RoundComplete
              playerName={current.name}
              result={state.result}
              pointsAwarded={state.pointsAwarded}
              entries={getLeaderboard(state)}
              highlightId={current.id}
              pendingElimination={state.pendingElimination}
              onSpare={() => guard(() => {
                const live = stateRef.current;
                if (!live) {
                  return;
                }
                commit(resolveElimination(live, false));
              })}
              onEliminate={() => guard(() => {
                const live = stateRef.current;
                if (!live) {
                  return;
                }
                commit(resolveElimination(live, true), 'fail');
              })}
              onNext={() => guard(() => {
                const live = stateRef.current;
                if (!live) {
                  return;
                }
                commit(nextPlayer(live));
              })}
            />
          </ScrollView>
        ) : null}

        {state.gamePhase === 'GAME_OVER' ? (
          <WinnerScreen
            winners={getWinners(state)}
            entries={getLeaderboard(state)}
            onAgain={() => guard(() => {
              const live = stateRef.current;
              if (!live) {
                return;
              }
              setRemaining(live.timerDuration);
              commit(resetGame(live), 'ready');
            })}
            onMenu={() => router.replace('/dashboard' as never)}
          />
        ) : null}

        <Modal visible={helpOpen} transparent animationType="fade" onRequestClose={() => setHelpOpen(false)}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>RAPID-FIRE</Text>
              <Text style={styles.notice}>Adults 18+ only. Say the answers out loud. The group judges them.</Text>
              {RAPID_FIRE_RULES.map(rule => (
                <Text key={rule} style={styles.rule}>• {rule}</Text>
              ))}
              <Pressable style={styles.primary} onPress={() => setHelpOpen(false)}>
                <Text style={styles.primaryText}>CLOSE</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1
  },
  flash: {
    ...StyleSheet.absoluteFillObject
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 8
  },
  headerText: {
    flex: 1
  },
  player: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 20
  },
  meta: {
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '700'
  },
  headerButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.2)'
  },
  headerButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12
  },
  play: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'space-between',
    gap: 16
  },
  actions: {
    gap: 10
  },
  primary: {
    backgroundColor: rapidPalette.yellow,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center'
  },
  primaryText: {
    color: '#000000',
    fontWeight: '900',
    fontSize: 18
  },
  secondary: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)'
  },
  secondaryText: {
    color: '#FFFFFF',
    fontWeight: '800'
  },
  disabled: {
    opacity: 0.35
  },
  paused: {
    gap: 8
  },
  pausedTitle: {
    color: rapidPalette.yellow,
    fontWeight: '900',
    fontSize: 22,
    textAlign: 'center'
  },
  pausedBody: {
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8
  },
  scroll: {
    flexGrow: 1
  },
  fallback: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 12
  },
  fallbackTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center'
  },
  fallbackBody: {
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: 20
  },
  modalCard: {
    backgroundColor: rapidPalette.dark,
    borderRadius: 24,
    padding: 20,
    gap: 8
  },
  modalTitle: {
    color: rapidPalette.yellow,
    fontWeight: '900',
    fontSize: 28,
    textAlign: 'center'
  },
  notice: {
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8
  },
  rule: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 22
  }
});
