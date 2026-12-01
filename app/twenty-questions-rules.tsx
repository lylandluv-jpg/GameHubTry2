import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { twentyQuestionsPalette } from '../src/games/twenty-questions/palette';
import { SecretCategory, TimerOption } from '../src/games/twenty-questions/TwentyQuestionsTypes';
import {
  CATEGORIES,
  DEFAULT_ROUNDS,
  DEFAULT_TIMER,
  MAX_ROUNDS,
  MIN_ROUNDS,
  TIMER_OPTIONS,
  TWENTY_QUESTIONS_RULES
} from '../src/games/twenty-questions/TwentyQuestionsUtils';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';

const CATEGORY_OPTIONS: { id: SecretCategory; label: string }[] = [
  { id: 'PEOPLE', label: 'People' },
  { id: 'PLACES', label: 'Places' },
  { id: 'THINGS', label: 'Things' }
];

export default function TwentyQuestionsRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();
  const [categories, setCategories] = useState<SecretCategory[]>(['PEOPLE', 'PLACES', 'THINGS']);
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);
  const [timer, setTimer] = useState<TimerOption>(DEFAULT_TIMER);

  useEffect(() => {
    animate();
  }, []);

  const toggle = (category: SecretCategory) => {
    setCategories(current => {
      if (current.includes(category)) {
        return current.length === 1 ? current : current.filter(item => item !== category);
      }
      return CATEGORIES.filter(item => item === category || current.includes(item));
    });
  };

  return (
    <LinearGradient colors={[twentyQuestionsPalette.dark, twentyQuestionsPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Animated.View style={animatedStyle}>
            <Text style={styles.title}>20 QUESTIONS</Text>
            <Text style={styles.subtitle}>One secret. Yes or no. One clock for the whole room.</Text>
            <View style={styles.card}>
              {TWENTY_QUESTIONS_RULES.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
              <Text style={styles.meta}>2 to 12 players. The keeper rotates each round.</Text>
            </View>
            <Text style={styles.section}>Deck</Text>
            <View style={styles.choiceRow}>
              {CATEGORY_OPTIONS.map(option => {
                const selected = categories.includes(option.id);
                return (
                  <Pressable key={option.id} style={[styles.chip, selected && styles.chipOn]} onPress={() => toggle(option.id)}>
                    <Text style={[styles.chipText, selected && styles.chipTextOn]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.section}>Shared timer</Text>
            <View style={styles.choiceRow}>
              {TIMER_OPTIONS.map(option => {
                const selected = option === timer;
                return (
                  <Pressable key={option} style={[styles.chip, selected && styles.chipOn]} onPress={() => setTimer(option)}>
                    <Text style={[styles.chipText, selected && styles.chipTextOn]}>{option}s</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.stepper}>
              <Text style={styles.section}>Rounds</Text>
              <View style={styles.stepControls}>
                <Pressable style={styles.step} onPress={() => setRounds(value => Math.max(MIN_ROUNDS, value - 1))}>
                  <Text style={styles.stepText}>-</Text>
                </Pressable>
                <Text style={styles.roundCount}>{rounds}</Text>
                <Pressable style={styles.step} onPress={() => setRounds(value => Math.min(MAX_ROUNDS, value + 1))}>
                  <Text style={styles.stepText}>+</Text>
                </Pressable>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable
            style={styles.primary}
            onPress={() => router.push({
              pathname: '/twenty-questions-setup',
              params: {
                rounds: String(rounds),
                categories: JSON.stringify(categories),
                timer: String(timer)
              }
            } as never)}
          >
            <Text style={styles.primaryText}>Next</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  back: { color: '#FFFFFF', fontWeight: '700', marginBottom: theme.spacing.md },
  title: { ...theme.typography.h1, color: '#FFFFFF', textAlign: 'center' },
  subtitle: {
    ...theme.typography.body,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    marginVertical: theme.spacing.md
  },
  card: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg
  },
  ruleRow: { flexDirection: 'row', marginBottom: theme.spacing.sm },
  ruleNumber: { color: twentyQuestionsPalette.gold, fontWeight: '800', width: 24 },
  ruleText: { color: '#FFFFFF', flex: 1 },
  meta: { color: 'rgba(255,255,255,0.8)', marginTop: theme.spacing.sm },
  section: { ...theme.typography.h3, color: '#FFFFFF', marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  chip: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm
  },
  chipOn: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  chipText: { color: '#FFFFFF', fontWeight: '700' },
  chipTextOn: { color: twentyQuestionsPalette.dark },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginTop: theme.spacing.lg
  },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  roundCount: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', minWidth: 28, textAlign: 'center' },
  footer: { padding: theme.spacing.lg },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  primaryText: { color: twentyQuestionsPalette.dark, fontWeight: '800', fontSize: 18 }
});
