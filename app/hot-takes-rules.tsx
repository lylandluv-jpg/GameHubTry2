import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hotTakesPalette } from '../src/games/hot-takes/palette';
import { HotTakesHeat } from '../src/games/hot-takes/HotTakesTypes';
import {
  DEFAULT_ROUNDS,
  HEATS,
  HOT_TAKES_RULES,
  MAX_ROUNDS,
  MIN_ROUNDS
} from '../src/games/hot-takes/HotTakesUtils';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';

const HEAT_OPTIONS: { id: HotTakesHeat; label: string }[] = [
  { id: 'MILD', label: 'Mild' },
  { id: 'SPICY', label: 'Spicy' },
  { id: 'UNCENSORED', label: 'Uncensored 18+' }
];

export default function HotTakesRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();
  const [heats, setHeats] = useState<HotTakesHeat[]>(['MILD']);
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);

  useEffect(() => {
    animate();
  }, []);

  const toggle = (heat: HotTakesHeat) => {
    setHeats(current => {
      if (current.includes(heat)) {
        return current.length === 1 ? current : current.filter(item => item !== heat);
      }
      return HEATS.filter(item => item === heat || current.includes(item));
    });
  };

  return (
    <LinearGradient colors={[hotTakesPalette.dark, hotTakesPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Animated.View style={animatedStyle}>
            <Text style={styles.title}>HOT TAKES</Text>
            <Text style={styles.subtitle}>A spicy opinion drops. Pick a side. The minority has to defend it.</Text>
            <View style={styles.card}>
              {HOT_TAKES_RULES.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
              <Text style={styles.meta}>3 to 12 players on one phone.</Text>
              <Text style={styles.house}>
                Keep it playful. No slurs, and nothing about people who are not in the room.
              </Text>
            </View>
            <Text style={styles.section}>Heat</Text>
            <View style={styles.choiceRow}>
              {HEAT_OPTIONS.map(option => {
                const selected = heats.includes(option.id);
                return (
                  <Pressable
                    key={option.id}
                    style={[styles.chip, selected && styles.chipOn]}
                    onPress={() => toggle(option.id)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextOn]}>{option.label}</Text>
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
              pathname: '/hot-takes-setup',
              params: {
                rounds: String(rounds),
                heats: JSON.stringify(heats)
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
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl
  },
  back: {
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: theme.spacing.md
  },
  title: {
    ...theme.typography.h1,
    color: '#FFFFFF',
    textAlign: 'center'
  },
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
  ruleRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.sm
  },
  ruleNumber: {
    color: hotTakesPalette.gold,
    fontWeight: '800',
    width: 24
  },
  ruleText: {
    color: '#FFFFFF',
    flex: 1
  },
  meta: {
    color: 'rgba(255,255,255,0.8)',
    marginTop: theme.spacing.sm
  },
  house: {
    color: hotTakesPalette.gold,
    marginTop: theme.spacing.md
  },
  section: {
    ...theme.typography.h3,
    color: '#FFFFFF',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm
  },
  chip: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm
  },
  chipOn: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF'
  },
  chipText: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  chipTextOn: {
    color: hotTakesPalette.dark
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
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
  stepText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700'
  },
  roundCount: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    minWidth: 28,
    textAlign: 'center'
  },
  footer: {
    padding: theme.spacing.lg
  },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  primaryText: {
    color: hotTakesPalette.dark,
    fontWeight: '800',
    fontSize: 18
  }
});
