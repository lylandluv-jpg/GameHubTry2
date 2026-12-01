import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { redFlagPalette } from '../src/games/red-flag/palette';
import {
  DEFAULT_ROUNDS,
  MAX_ROUNDS,
  MIN_ROUNDS,
  RED_FLAG_RULES
} from '../src/games/red-flag/RedFlagUtils';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';

export default function RedFlagRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);

  useEffect(() => {
    animate();
  }, []);

  return (
    <LinearGradient colors={[redFlagPalette.dark, redFlagPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Animated.View style={animatedStyle}>
            <Text style={styles.title}>RED FLAG</Text>
            <Text style={styles.subtitle}>Two dates. One secret dealbreaker each. The room picks which date survives.</Text>
            <View style={styles.card}>
              {RED_FLAG_RULES.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
              <Text style={styles.meta}>3 to 8 players. Dealbreakers are capped at 70 characters.</Text>
              <Text style={styles.house}>Keep the dealbreakers playful. No slurs, and nothing about people who are not in the room.</Text>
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
              pathname: '/red-flag-setup',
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
  ruleNumber: { color: redFlagPalette.gold, fontWeight: '800', width: 24 },
  ruleText: { color: '#FFFFFF', flex: 1 },
  meta: { color: 'rgba(255,255,255,0.8)', marginTop: theme.spacing.sm },
  house: { color: redFlagPalette.gold, marginTop: theme.spacing.md },
  section: { ...theme.typography.h3, color: '#FFFFFF', marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm },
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
  primaryText: { color: redFlagPalette.dark, fontWeight: '800', fontSize: 18 }
});
