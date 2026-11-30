import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../src/systems/ThemeSystem';
import { questionsFor } from '../src/games/uncensored-couples/data/coupleQuestions';
import {
  CoupleDifficulty,
  DEFAULT_QUESTION_COUNT,
  DIFFICULTY_LABELS,
  DIFFICULTY_ORDER,
  MAX_QUESTION_COUNT,
  MIN_QUESTION_COUNT
} from '../src/games/uncensored-couples/engine/CouplesMatchTypes';
import { couplesPalette } from '../src/games/uncensored-couples/palette';

const MODE_COPY: Record<CoupleDifficulty, string> = {
  FUN: 'Habits, personality, and everyday life',
  ROMANTIC: 'Affection, dates, and flirty questions',
  UNCENSORED: 'Intimate 18+ questions you can always skip'
};

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export default function UncensoredCouplesSetupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ difficulties?: string; questionCount?: string }>();
  const initialDifficulties = (() => {
    try {
      const parsed = JSON.parse(readParam(params.difficulties)) as CoupleDifficulty[];
      const clean = DIFFICULTY_ORDER.filter(item => parsed.includes(item));
      return clean.length > 0 ? clean : (['FUN'] as CoupleDifficulty[]);
    } catch {
      return ['FUN'] as CoupleDifficulty[];
    }
  })();
  const initialCount = Number(readParam(params.questionCount)) || DEFAULT_QUESTION_COUNT;

  const [partnerA, setPartnerA] = useState('Partner A');
  const [partnerB, setPartnerB] = useState('Partner B');
  const [difficulties, setDifficulties] = useState<CoupleDifficulty[]>(initialDifficulties);
  const [questionCount, setQuestionCount] = useState(
    Math.min(MAX_QUESTION_COUNT, Math.max(MIN_QUESTION_COUNT, initialCount))
  );
  const [shuffle, setShuffle] = useState(true);
  const [allowSkip, setAllowSkip] = useState(true);
  const [allowManualOverride, setAllowManualOverride] = useState(true);
  const [showDetailedResults, setShowDetailedResults] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [consented, setConsented] = useState(false);

  const available = questionsFor(difficulties).length;
  const needsConsent = difficulties.includes('UNCENSORED');

  const toggle = (difficulty: CoupleDifficulty) => {
    setDifficulties(current => {
      if (current.includes(difficulty)) {
        if (current.length === 1) {
          return current;
        }
        return current.filter(item => item !== difficulty);
      }
      return DIFFICULTY_ORDER.filter(item => item === difficulty || current.includes(item));
    });
    if (difficulty === 'UNCENSORED') {
      setConsented(false);
    }
  };

  const continueGame = () => {
    if (!partnerA.trim() || !partnerB.trim()) {
      Alert.alert('Names needed', 'Add a name for both partners.');
      return;
    }
    if (questionCount > available) {
      Alert.alert('Not enough questions', `This mix has ${available} questions.`);
      return;
    }
    if (needsConsent && !consented) {
      Alert.alert('Adults only', 'Both players need to confirm they are 18+ and want intimate questions.');
      return;
    }
    router.push({
      pathname: '/uncensored-couples',
      params: {
        sessionId: String(Date.now()),
        partnerA: partnerA.trim(),
        partnerB: partnerB.trim(),
        difficulties: JSON.stringify(difficulties),
        questionCount: String(questionCount),
        settings: JSON.stringify({
          shuffle,
          allowSkip,
          allowManualOverride,
          showDetailedResults,
          soundEnabled,
          hapticsEnabled
        })
      }
    } as never);
  };

  return (
    <LinearGradient colors={[couplesPalette.dark, couplesPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Player setup</Text>
          <Text style={styles.subtitle}>Two names, one phone. Partner A answers first.</Text>

          <View style={styles.card}>
            <Text style={styles.section}>Partners</Text>
            <TextInput
              value={partnerA}
              onChangeText={setPartnerA}
              placeholder="Partner A"
              placeholderTextColor="rgba(255,255,255,0.45)"
              style={styles.input}
            />
            <TextInput
              value={partnerB}
              onChangeText={setPartnerB}
              placeholder="Partner B"
              placeholderTextColor="rgba(255,255,255,0.45)"
              style={styles.input}
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Categories</Text>
            <Text style={styles.hint}>Choose one category or mix them. {available} questions available.</Text>
            <Pressable
              style={[styles.diff, difficulties.length === 3 && styles.diffOn]}
              onPress={() => {
                if (!difficulties.includes('UNCENSORED')) {
                  setConsented(false);
                }
                setDifficulties([...DIFFICULTY_ORDER]);
              }}
            >
              <Text style={[styles.diffLabel, difficulties.length === 3 && styles.diffLabelOn]}>Mixed Mode</Text>
              <Text style={[styles.diffDetail, difficulties.length === 3 && styles.diffDetailOn]}>
                Fun, romantic, and uncensored questions together
              </Text>
            </Pressable>
            {DIFFICULTY_ORDER.map(difficulty => {
              const selected = difficulties.includes(difficulty);
              return (
                <Pressable
                  key={difficulty}
                  style={[styles.diff, selected && styles.diffOn]}
                  onPress={() => toggle(difficulty)}
                >
                  <Text style={[styles.diffLabel, selected && styles.diffLabelOn]}>
                    {DIFFICULTY_LABELS[difficulty]}
                  </Text>
                  <Text style={[styles.diffDetail, selected && styles.diffDetailOn]}>{MODE_COPY[difficulty]}</Text>
                </Pressable>
              );
            })}
            {difficulties.length === 3 ? (
              <Text style={styles.mixed}>Mixed Mode is on. All three categories can appear.</Text>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Questions</Text>
            <View style={styles.stepper}>
              <Pressable
                style={styles.step}
                onPress={() => setQuestionCount(count => Math.max(MIN_QUESTION_COUNT, count - 1))}
              >
                <Text style={styles.stepText}>-</Text>
              </Pressable>
              <Text style={styles.count}>{questionCount}</Text>
              <Pressable
                style={styles.step}
                onPress={() => setQuestionCount(count => Math.min(MAX_QUESTION_COUNT, available, count + 1))}
              >
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
            <Text style={styles.hint}>Minimum {MIN_QUESTION_COUNT}, maximum {MAX_QUESTION_COUNT}.</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Settings</Text>
            <Text style={styles.hint}>Haptics buzz the phone. Sound makes those buzzes stronger.</Text>
            <Setting label="Sound" value={soundEnabled} onChange={setSoundEnabled} />
            <Setting label="Haptics" value={hapticsEnabled} onChange={setHapticsEnabled} />
            <Setting label="Shuffle questions" value={shuffle} onChange={setShuffle} />
            <Setting label="Allow skipping" value={allowSkip} onChange={setAllowSkip} />
            <Setting label="Manual match override" value={allowManualOverride} onChange={setAllowManualOverride} />
            <Setting label="Detailed results" value={showDetailedResults} onChange={setShowDetailedResults} />
          </View>

          {needsConsent ? (
            <Pressable style={styles.consent} onPress={() => setConsented(value => !value)}>
              <View style={[styles.box, consented && styles.boxOn]}>
                {consented ? <Text style={styles.boxMark}>✓</Text> : null}
              </View>
              <Text style={styles.consentText}>
                We are both 18 or older, and we both want to include intimate questions. Either of us can skip any question.
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>
        <View style={styles.footer}>
          <Pressable style={styles.primary} onPress={continueGame}>
            <Text style={styles.primaryText}>CONTINUE</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

function Setting({
  label,
  value,
  onChange
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.setting}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#3A2358', true: couplesPalette.green }}
        thumbColor={couplesPalette.white}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xl
  },
  back: {
    color: couplesPalette.white,
    fontWeight: '700'
  },
  title: {
    ...theme.typography.h1,
    color: couplesPalette.white
  },
  subtitle: {
    color: 'rgba(255,255,255,0.8)'
  },
  card: {
    backgroundColor: 'rgba(59, 21, 112, 0.92)',
    borderRadius: theme.borderRadius.xl,
    borderWidth: 2,
    borderColor: couplesPalette.white,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm
  },
  section: {
    color: couplesPalette.white,
    fontWeight: '900',
    fontSize: 18
  },
  hint: {
    color: 'rgba(255,255,255,0.75)'
  },
  input: {
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    color: couplesPalette.white,
    padding: theme.spacing.md,
    fontSize: 18
  },
  diff: {
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
    padding: theme.spacing.md
  },
  diffOn: {
    backgroundColor: couplesPalette.yellow,
    borderColor: couplesPalette.yellow
  },
  diffLabel: {
    color: couplesPalette.white,
    fontWeight: '800'
  },
  diffLabelOn: {
    color: couplesPalette.ink
  },
  diffDetail: {
    color: 'rgba(255,255,255,0.75)',
    marginTop: 4
  },
  diffDetailOn: {
    color: couplesPalette.ink
  },
  mixed: {
    color: couplesPalette.gold,
    fontWeight: '700'
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.lg
  },
  step: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: couplesPalette.yellow,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: {
    color: couplesPalette.ink,
    fontSize: 28,
    fontWeight: '900'
  },
  count: {
    color: couplesPalette.white,
    fontSize: 36,
    fontWeight: '900',
    minWidth: 64,
    textAlign: 'center'
  },
  setting: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  settingLabel: {
    color: couplesPalette.white,
    fontWeight: '700',
    flex: 1
  },
  consent: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    alignItems: 'flex-start'
  },
  box: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: couplesPalette.white,
    alignItems: 'center',
    justifyContent: 'center'
  },
  boxOn: {
    backgroundColor: couplesPalette.yellow
  },
  boxMark: {
    color: couplesPalette.ink,
    fontWeight: '900'
  },
  consentText: {
    color: couplesPalette.white,
    flex: 1,
    lineHeight: 22
  },
  footer: {
    padding: theme.spacing.lg
  },
  primary: {
    backgroundColor: couplesPalette.yellow,
    borderRadius: 999,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryText: {
    color: couplesPalette.ink,
    fontWeight: '900',
    fontSize: 18
  }
});
