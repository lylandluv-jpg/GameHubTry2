import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { rapidPalette } from '../src/games/rapid-fire/palette';
import { RapidFireDifficulty } from '../src/games/rapid-fire/RapidFireTypes';
import {
  DEFAULT_ROUNDS,
  MAX_ROUNDS,
  MIN_ROUNDS,
  RAPID_FIRE_RULES
} from '../src/games/rapid-fire/RapidFireUtils';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';

const DIFFICULTY_OPTIONS: { id: RapidFireDifficulty; label: string }[] = [
  { id: 'FUN', label: 'Fun & Embarrassing' },
  { id: 'SPICY', label: 'Flirty & Spicy' },
  { id: 'EXTREME', label: 'Extreme 18+' }
];

export default function RapidFireChallengeRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();
  const [difficulties, setDifficulties] = useState<RapidFireDifficulty[]>(['FUN']);
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);

  useEffect(() => {
    animate();
  }, []);

  const toggle = (difficulty: RapidFireDifficulty) => {
    setDifficulties(current => {
      if (current.includes(difficulty)) {
        return current.length === 1 ? current : current.filter(item => item !== difficulty);
      }
      return [...current, difficulty];
    });
  };

  return (
    <LinearGradient colors={[rapidPalette.dark, rapidPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Animated.View style={animatedStyle}>
            <Text style={styles.title}>RAPID-FIRE</Text>
            <Text style={styles.subtitle}>5 seconds. 3 answers. No excuses!</Text>
            <Text style={styles.notice}>Adults 18+ only. Answers are spoken. The group judges them. Nothing is recorded.</Text>
            <View style={styles.card}>
              {RAPID_FIRE_RULES.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.section}>Difficulty</Text>
            <View style={styles.choiceRow}>
              {DIFFICULTY_OPTIONS.map(option => {
                const selected = difficulties.includes(option.id);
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
                <Pressable
                  style={styles.step}
                  onPress={() => setRounds(value => Math.max(MIN_ROUNDS, value - 1))}
                >
                  <Text style={styles.stepText}>-</Text>
                </Pressable>
                <Text style={styles.roundCount}>{rounds}</Text>
                <Pressable
                  style={styles.step}
                  onPress={() => setRounds(value => Math.min(MAX_ROUNDS, value + 1))}
                >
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
              pathname: '/rapid-fire-challenge-setup',
              params: {
                rounds: String(rounds),
                difficulties: JSON.stringify(difficulties)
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
  fill: {
    flex: 1
  },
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
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '900',
    textAlign: 'center'
  },
  subtitle: {
    color: rapidPalette.yellow,
    textAlign: 'center',
    fontWeight: '800',
    fontSize: 16,
    marginTop: 6,
    marginBottom: 10
  },
  notice: {
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 16
  },
  card: {
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: 20,
    padding: 16
  },
  ruleRow: {
    flexDirection: 'row',
    marginBottom: 10
  },
  ruleNumber: {
    color: rapidPalette.yellow,
    fontWeight: '900',
    width: 24
  },
  ruleText: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 16,
    lineHeight: 22
  },
  section: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 18,
    marginTop: 18,
    marginBottom: 8
  },
  choiceRow: {
    gap: 8
  },
  chip: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    paddingVertical: 12,
    paddingHorizontal: 14
  },
  chipOn: {
    backgroundColor: rapidPalette.yellow,
    borderColor: rapidPalette.yellow
  },
  chipText: {
    color: '#FFFFFF',
    fontWeight: '800',
    textAlign: 'center'
  },
  chipTextOn: {
    color: '#000000'
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  stepControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10
  },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900'
  },
  roundCount: {
    color: rapidPalette.yellow,
    fontSize: 28,
    fontWeight: '900',
    minWidth: 40,
    textAlign: 'center'
  },
  footer: {
    padding: 16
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
  }
});
