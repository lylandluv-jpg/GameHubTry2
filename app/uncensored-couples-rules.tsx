import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';
import { contentPreview } from '../src/games/uncensored-couples/data/coupleQuestions';
import {
  CoupleDifficulty,
  DEFAULT_QUESTION_COUNT,
  DIFFICULTY_LABELS,
  DIFFICULTY_ORDER,
  MAX_QUESTION_COUNT,
  MIN_QUESTION_COUNT
} from '../src/games/uncensored-couples/engine/CouplesMatchTypes';
import { couplesPalette } from '../src/games/uncensored-couples/palette';

const rules = [
  'Partner A answers all the questions first.',
  'Partner B must leave the room or look away.',
  'Pass the phone to Partner B.',
  "Partner B predicts Partner A's answers.",
  'Reveal both answers together.',
  'Every matching answer earns one point.',
  'Discover your compatibility percentage at the end.'
];

const preview = contentPreview();

export default function UncensoredCouplesRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();
  const [difficulties, setDifficulties] = useState<CoupleDifficulty[]>(['FUN']);
  const [questionCount, setQuestionCount] = useState(DEFAULT_QUESTION_COUNT);

  useEffect(() => {
    animate();
  }, []);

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
  };

  return (
    <LinearGradient colors={[couplesPalette.dark, couplesPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Animated.View style={animatedStyle}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>18+</Text>
            </View>
            <Text style={styles.title}>UNCENSORED COUPLES</Text>
            <Text style={styles.subtitle}>How well do you REALLY know your partner?</Text>
            <Text style={styles.notice}>
              Adults only. Intimate questions are consensual, never required, and always skippable.
            </Text>
            <View style={styles.card}>
              {rules.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.section}>Difficulty</Text>
            <View style={styles.choiceRow}>
              {DIFFICULTY_ORDER.map(difficulty => {
                const selected = difficulties.includes(difficulty);
                return (
                  <Pressable
                    key={difficulty}
                    style={[styles.choice, selected && styles.choiceOn]}
                    onPress={() => toggle(difficulty)}
                  >
                    <Text style={[styles.choiceText, selected && styles.choiceTextOn]}>
                      {DIFFICULTY_LABELS[difficulty]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.section}>Number of questions</Text>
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
                onPress={() => setQuestionCount(count => Math.min(MAX_QUESTION_COUNT, count + 1))}
              >
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
            <Text style={styles.section}>Content preview</Text>
            {preview.map(item => (
              <View key={item.difficulty} style={styles.preview}>
                <Text style={styles.previewLabel}>{DIFFICULTY_LABELS[item.difficulty]}</Text>
                <Text style={styles.previewText}>{item.text}</Text>
              </View>
            ))}
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable
            style={styles.primary}
            onPress={() => router.push({
              pathname: '/uncensored-couples-setup',
              params: {
                difficulties: JSON.stringify(difficulties),
                questionCount: String(questionCount)
              }
            } as never)}
          >
            <Text style={styles.primaryText}>Start Game</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl
  },
  back: {
    color: couplesPalette.white,
    fontWeight: '700',
    marginBottom: theme.spacing.md
  },
  badge: {
    alignSelf: 'center',
    backgroundColor: couplesPalette.red,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: theme.spacing.sm
  },
  badgeText: {
    color: couplesPalette.white,
    fontWeight: '900'
  },
  title: {
    ...theme.typography.h1,
    color: couplesPalette.white,
    textAlign: 'center'
  },
  subtitle: {
    color: couplesPalette.yellow,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.md
  },
  notice: {
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    marginBottom: theme.spacing.lg
  },
  card: {
    backgroundColor: 'rgba(59, 21, 112, 0.92)',
    borderRadius: theme.borderRadius.xl,
    borderWidth: 2,
    borderColor: couplesPalette.white,
    padding: theme.spacing.lg
  },
  ruleRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.md
  },
  ruleNumber: {
    color: couplesPalette.yellow,
    fontWeight: '800',
    width: 24
  },
  ruleText: {
    color: couplesPalette.white,
    flex: 1,
    fontSize: 16,
    lineHeight: 22
  },
  section: {
    color: couplesPalette.white,
    fontWeight: '900',
    fontSize: 18,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm
  },
  choiceRow: {
    gap: theme.spacing.sm
  },
  choice: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.md
  },
  choiceOn: {
    backgroundColor: couplesPalette.yellow,
    borderColor: couplesPalette.yellow
  },
  choiceText: {
    color: couplesPalette.white,
    fontWeight: '800',
    textAlign: 'center'
  },
  choiceTextOn: {
    color: couplesPalette.ink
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
  preview: {
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm
  },
  previewLabel: {
    color: couplesPalette.gold,
    fontWeight: '800',
    marginBottom: 4
  },
  previewText: {
    color: couplesPalette.white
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
