import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { mostLikelyToDrinkPalette } from '../src/games/most-likely-to-drink/palette';
import {
  DEFAULT_ROUNDS,
  MAX_ROUNDS,
  MIN_ROUNDS,
  MOST_LIKELY_TO_DRINK_RULES
} from '../src/games/most-likely-to-drink/MostLikelyToDrinkUtils';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';

export default function MostLikelyToDrinkRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);

  useEffect(() => {
    animate();
  }, []);

  return (
    <LinearGradient colors={[mostLikelyToDrinkPalette.dark, mostLikelyToDrinkPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Animated.View style={animatedStyle}>
            <Text style={styles.title}>MOST LIKELY TO DRINK</Text>
            <Text style={styles.subtitle}>
              A situation hits the screen. The room points. The chosen player drinks.
            </Text>
            <View style={styles.card}>
              {MOST_LIKELY_TO_DRINK_RULES.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
              <Text style={styles.meta}>3 to 10 players. Separate from Most Likely To, which is a vote-and-debate game.</Text>
            </View>
            <View style={styles.stepper}>
              <Text style={styles.section}>Prompts</Text>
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
            <Text style={styles.note}>Eight prompts is a short round. Anyone can pass a penalty.</Text>
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable
            style={styles.primary}
            onPress={() => router.push({
              pathname: '/most-likely-to-drink-setup',
              params: { rounds: String(rounds) }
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
  title: { ...theme.typography.h1, color: '#FFFFFF' },
  subtitle: { color: 'rgba(255,255,255,0.86)', marginBottom: theme.spacing.lg, fontSize: 16, lineHeight: 24 },
  card: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg
  },
  ruleRow: { flexDirection: 'row', marginBottom: theme.spacing.sm },
  ruleNumber: { color: mostLikelyToDrinkPalette.gold, fontWeight: '800', width: 24 },
  ruleText: { color: '#FFFFFF', flex: 1, lineHeight: 22 },
  meta: { color: 'rgba(255,255,255,0.7)', marginTop: theme.spacing.sm },
  section: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  stepper: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepControls: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepText: { color: mostLikelyToDrinkPalette.ink, fontSize: 22, fontWeight: '800' },
  roundCount: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', minWidth: 24, textAlign: 'center' },
  note: { color: 'rgba(255,255,255,0.75)', marginTop: theme.spacing.md },
  footer: { padding: theme.spacing.lg },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  primaryText: { color: mostLikelyToDrinkPalette.ink, fontWeight: '800', fontSize: 16 }
});
