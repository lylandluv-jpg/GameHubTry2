import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../systems/ThemeSystem';
import AnswerInput from './components/AnswerInput';
import CoupleQuestionCard from './components/CoupleQuestionCard';
import FinalResult from './components/FinalResult';
import MatchRevealCard from './components/MatchRevealCard';
import PlayerHandoff from './components/PlayerHandoff';
import { clearCouplesSession, openCouplesSession } from './CouplesSession';
import { CouplesMatchEngine } from './engine/CouplesMatchEngine';
import {
  CoupleDifficulty,
  CouplesGameConfig,
  CouplesSnapshot,
  DIFFICULTY_ORDER
} from './engine/CouplesMatchTypes';
import { playCouplesCue } from './feedback';
import { couplesPalette } from './palette';
import { personalizeCoupleText } from './personalize';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: {
  sessionId?: string | string[];
  partnerA?: string | string[];
  partnerB?: string | string[];
  difficulties?: string | string[];
  questionCount?: string | string[];
  settings?: string | string[];
}): { key: string; config: CouplesGameConfig } | null {
  try {
    const difficulties = JSON.parse(readParam(params.difficulties)) as CoupleDifficulty[];
    const settings = JSON.parse(readParam(params.settings)) as Omit<
      CouplesGameConfig,
      'partnerA' | 'partnerB' | 'difficulties' | 'questionCount'
    >;
    if (!Array.isArray(difficulties) || difficulties.some(item => !DIFFICULTY_ORDER.includes(item))) {
      return null;
    }
    const questionCount = Number(readParam(params.questionCount));
    return {
      key: readParam(params.sessionId),
      config: {
        partnerA: readParam(params.partnerA),
        partnerB: readParam(params.partnerB),
        difficulties,
        questionCount,
        ...settings
      }
    };
  } catch {
    return null;
  }
}

export default function UncensoredCouplesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    sessionId?: string;
    partnerA?: string;
    partnerB?: string;
    difficulties?: string;
    questionCount?: string;
    settings?: string;
  }>();
  const parsed = useMemo(
    () => parseConfig(params),
    [params.sessionId, params.partnerA, params.partnerB, params.difficulties, params.questionCount, params.settings]
  );
  const engineRef = useRef<CouplesMatchEngine | null>(null);
  const [snapshot, setSnapshot] = useState<CouplesSnapshot | null>(null);
  const [draft, setDraft] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [draftKey, setDraftKey] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!parsed || !parsed.key) {
      setFailed(true);
      return;
    }
    try {
      const engine = openCouplesSession(parsed.key, parsed.config);
      engineRef.current = engine;
      setSnapshot(engine.getSnapshot());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [parsed]);

  const sync = () => {
    const engine = engineRef.current;
    if (!engine) {
      return;
    }
    setSnapshot(engine.getSnapshot());
  };

  const answering = snapshot && (snapshot.phase === 'PARTNER_A' || snapshot.phase === 'PARTNER_B')
    ? snapshot
    : null;
  const questionKey = answering
    ? `${answering.phase}:${answering.status}:${answering.currentQuestionIndex}`
    : 'hidden';
  if (draftKey !== questionKey) {
    setDraftKey(questionKey);
    if (answering && answering.status === 'ANSWERING' && answering.currentAnswer && !answering.currentAnswer.skipped) {
      setSelectedOption(answering.currentAnswer.optionId);
      setDraft(answering.currentAnswer.text ?? '');
    } else {
      setSelectedOption(null);
      setDraft('');
    }
  }

  useEffect(() => {
    if (!snapshot || snapshot.phase !== 'REVEAL' || !snapshot.currentComparison) {
      return;
    }
    const comparison = snapshot.currentComparison;
    playCouplesCue(
      comparison.skipped ? 'tap' : comparison.isMatch ? 'match' : 'mismatch',
      snapshot
    );
  }, [snapshot]);

  const resultPhase = snapshot?.phase;
  const resultSound = snapshot?.soundEnabled;
  const resultHaptics = snapshot?.hapticsEnabled;
  useEffect(() => {
    if (resultPhase !== 'RESULTS' || resultSound === undefined || resultHaptics === undefined) {
      return;
    }
    playCouplesCue('win', { soundEnabled: resultSound, hapticsEnabled: resultHaptics });
  }, [resultHaptics, resultPhase, resultSound]);

  const leave = () => {
    Alert.alert('Leave game?', 'This round will close and the answers will be cleared.', [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          clearCouplesSession();
          router.replace('/dashboard' as never);
        }
      }
    ]);
  };

  if (failed || !snapshot) {
    return (
      <LinearGradient colors={[couplesPalette.dark, couplesPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.fallback}>
          <Text style={styles.fallbackTitle}>Setup required</Text>
          <Text style={styles.fallbackBody}>Choose both partners and a category before starting.</Text>
          <Pressable style={styles.primary} onPress={() => router.replace('/uncensored-couples-setup' as never)}>
            <Text style={styles.primaryText}>GO TO SETUP</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const feedback = {
    soundEnabled: snapshot.soundEnabled,
    hapticsEnabled: snapshot.hapticsEnabled
  };

  const saveCurrent = (answer: string | null) => {
    const engine = engineRef.current;
    if (!engine || (snapshot.phase !== 'PARTNER_A' && snapshot.phase !== 'PARTNER_B')) {
      return;
    }
    const question = snapshot.currentQuestion;
    if (!question) {
      return;
    }
    if (snapshot.phase === 'PARTNER_A') {
      engine.submitPartnerAAnswer(question.id, answer);
    } else {
      engine.submitPartnerBAnswer(question.id, answer);
    }
    if (snapshot.currentQuestionIndex < snapshot.questionCount - 1) {
      engine.setQuestionIndex(snapshot.currentQuestionIndex + 1);
    } else {
      engine.markAnsweringReady();
    }
    playCouplesCue('tap', feedback);
    sync();
  };

  const onNext = () => {
    const answer = selectedOption ?? draft.trim();
    if (!answer) {
      Alert.alert('Answer needed', 'Enter an answer, or skip this question.');
      return;
    }
    try {
      saveCurrent(answer);
    } catch (error) {
      Alert.alert('Try again', error instanceof Error ? error.message : 'That answer could not be saved.');
    }
  };

  const onSkip = () => {
    try {
      saveCurrent(null);
    } catch (error) {
      Alert.alert('Skip unavailable', error instanceof Error ? error.message : 'This question cannot be skipped.');
    }
  };

  const onPrevious = () => {
    const engine = engineRef.current;
    if (!engine || (snapshot.phase !== 'PARTNER_A' && snapshot.phase !== 'PARTNER_B')) {
      return;
    }
    if (snapshot.currentQuestionIndex === 0) {
      return;
    }
    engine.setQuestionIndex(snapshot.currentQuestionIndex - 1);
    sync();
  };

  return (
    <LinearGradient colors={[couplesPalette.dark, couplesPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={leave}>
            <Text style={styles.back}>Exit</Text>
          </Pressable>

          {snapshot.phase === 'PARTNER_A' || snapshot.phase === 'PARTNER_B' ? (
            snapshot.status === 'READY' ? (
              <View style={styles.panel}>
                <Text style={styles.kicker}>
                  {snapshot.phase === 'PARTNER_A' ? 'PARTNER A HAS FINISHED!' : 'ALL ANSWERS LOCKED!'}
                </Text>
                <Text style={styles.headline}>
                  {snapshot.phase === 'PARTNER_A'
                    ? `Pass the phone to ${snapshot.partnerBName}.`
                    : 'Ready to discover how well you know each other?'}
                </Text>
                <Pressable
                  style={styles.secondary}
                  onPress={() => {
                    engineRef.current?.reopenAnswering();
                    sync();
                  }}
                >
                  <Text style={styles.secondaryText}>EDIT LAST ANSWERS</Text>
                </Pressable>
                <Pressable
                  style={styles.primary}
                  onPress={() => {
                    try {
                      if (snapshot.phase === 'PARTNER_A') {
                        engineRef.current?.finishPartnerAPhase();
                      } else {
                        engineRef.current?.finishPartnerBPhase();
                      }
                      setReviewing(false);
                      sync();
                    } catch (error) {
                      Alert.alert('Not ready', error instanceof Error ? error.message : 'Finish every question first.');
                    }
                  }}
                >
                  <Text style={styles.primaryText}>
                    {snapshot.phase === 'PARTNER_A' ? 'HAND OVER PHONE' : 'REVEAL OUR MATCH!'}
                  </Text>
                </Pressable>
              </View>
            ) : snapshot.currentQuestion ? (
              <View>
                <Text style={styles.kicker}>
                  {snapshot.phase === 'PARTNER_A' ? "PARTNER A'S TURN" : 'HOW WELL DO YOU KNOW YOUR PARTNER?'}
                </Text>
                <Text style={styles.sub}>
                  {snapshot.phase === 'PARTNER_A'
                    ? "Answer honestly. Your partner won't see your answers yet!"
                    : `Predict what ${snapshot.partnerAName} answered!`}
                </Text>
                <CoupleQuestionCard
                  key={snapshot.currentQuestion.id}
                  index={snapshot.currentQuestionIndex}
                  total={snapshot.questionCount}
                  category={snapshot.currentQuestion.category}
                  difficulty={snapshot.currentQuestion.difficulty}
                  prompt={personalizeCoupleText(
                    snapshot.currentQuestion.text,
                    snapshot.partnerAName,
                    snapshot.partnerBName
                  )}
                >
                  <AnswerInput
                    options={snapshot.currentQuestion.options?.map(option => ({
                      ...option,
                      label: personalizeCoupleText(option.label, snapshot.partnerAName, snapshot.partnerBName)
                    }))}
                    selectedOptionId={selectedOption}
                    draft={draft}
                    onSelect={optionId => {
                      setSelectedOption(optionId);
                      setDraft('');
                    }}
                    onDraft={value => {
                      setDraft(value);
                      setSelectedOption(null);
                    }}
                  />
                </CoupleQuestionCard>
                <View style={styles.row}>
                  <Pressable
                    style={[styles.secondary, styles.flex]}
                    onPress={onPrevious}
                    disabled={snapshot.currentQuestionIndex === 0}
                  >
                    <Text style={styles.secondaryText}>PREVIOUS</Text>
                  </Pressable>
                  {snapshot.allowSkip ? (
                    <Pressable style={[styles.secondary, styles.flex]} onPress={onSkip}>
                      <Text style={styles.secondaryText}>SKIP QUESTION</Text>
                    </Pressable>
                  ) : null}
                </View>
                <Pressable style={styles.primary} onPress={onNext}>
                  <Text style={styles.primaryText}>NEXT QUESTION</Text>
                </Pressable>
              </View>
            ) : null
          ) : null}

          {snapshot.phase === 'HANDOFF' ? (
            <View>
              <PlayerHandoff partnerName={snapshot.partnerBName} />
              <Pressable
                style={styles.primary}
                onPress={() => {
                  engineRef.current?.startPartnerBPhase();
                  playCouplesCue('tap', feedback);
                  sync();
                }}
              >
                <Text style={styles.primaryText}>I'M READY</Text>
              </Pressable>
            </View>
          ) : null}

          {snapshot.phase === 'REVEAL' && snapshot.currentComparison ? (
            <View>
              <MatchRevealCard
                key={`${snapshot.currentComparison.questionId}-${snapshot.currentComparison.isMatch}`}
                index={snapshot.revealQuestionIndex}
                total={snapshot.questionCount}
                comparison={snapshot.currentComparison}
                partnerAName={snapshot.partnerAName}
                partnerBName={snapshot.partnerBName}
                streak={snapshot.streak}
                allowOverride={snapshot.allowManualOverride}
                onOverride={isMatch => {
                  engineRef.current?.overrideMatchResult(snapshot.currentComparison!.questionId, isMatch);
                  playCouplesCue(isMatch ? 'match' : 'mismatch', feedback);
                  sync();
                }}
              />
              <View style={styles.row}>
                <Pressable
                  style={[styles.secondary, styles.flex]}
                  onPress={() => {
                    engineRef.current?.previousReveal();
                    sync();
                  }}
                >
                  <Text style={styles.secondaryText}>PREVIOUS</Text>
                </Pressable>
                <Pressable
                  style={[styles.primary, styles.flex]}
                  onPress={() => {
                    engineRef.current?.nextReveal();
                    sync();
                  }}
                >
                  <Text style={styles.primaryText}>
                    {snapshot.revealQuestionIndex === snapshot.questionCount - 1 ? 'SEE RESULTS' : 'NEXT REVEAL'}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {snapshot.phase === 'RESULTS' && !reviewing ? (
            <FinalResult
              snapshot={snapshot}
              onReview={() => setReviewing(true)}
              onReplay={() => {
                engineRef.current?.resetGame();
                setReviewing(false);
                sync();
              }}
              onMenu={() => {
                clearCouplesSession();
                router.replace('/dashboard' as never);
              }}
            />
          ) : null}

          {snapshot.phase === 'RESULTS' && reviewing ? (
            <View style={styles.stack}>
              <Text style={styles.kicker}>REVIEW ANSWERS</Text>
              {snapshot.comparisons.map((comparison, index) => (
                <MatchRevealCard
                  key={comparison.questionId}
                  index={index}
                  total={snapshot.questionCount}
                  comparison={comparison}
                  partnerAName={snapshot.partnerAName}
                  partnerBName={snapshot.partnerBName}
                  streak={0}
                  celebrate={false}
                  allowOverride={snapshot.allowManualOverride}
                  onOverride={isMatch => {
                    engineRef.current?.overrideMatchResult(comparison.questionId, isMatch);
                    sync();
                  }}
                />
              ))}
              <Pressable style={styles.primary} onPress={() => setReviewing(false)}>
                <Text style={styles.primaryText}>BACK TO RESULTS</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xxl
  },
  back: {
    color: couplesPalette.white,
    fontWeight: '700'
  },
  kicker: {
    color: couplesPalette.yellow,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center'
  },
  sub: {
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  panel: {
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.xl
  },
  headline: {
    color: couplesPalette.white,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    textAlign: 'center'
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md
  },
  flex: {
    flex: 1
  },
  stack: {
    gap: theme.spacing.md
  },
  primary: {
    backgroundColor: couplesPalette.yellow,
    borderRadius: 999,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing.md
  },
  primaryText: {
    color: couplesPalette.ink,
    fontWeight: '900',
    fontSize: 16,
    textAlign: 'center'
  },
  secondary: {
    borderRadius: 999,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: couplesPalette.white,
    paddingHorizontal: theme.spacing.md
  },
  secondaryText: {
    color: couplesPalette.white,
    fontWeight: '800',
    textAlign: 'center'
  },
  fallback: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg
  },
  fallbackTitle: {
    color: couplesPalette.white,
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center'
  },
  fallbackBody: {
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginVertical: theme.spacing.md
  }
});
