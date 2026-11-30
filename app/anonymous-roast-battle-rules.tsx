import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';
import { roastPalette } from '../src/games/anonymous-roast-battle/palette';

const rules = [
  'Select a Guest of Honor.',
  'Everyone secretly writes a roast.',
  'No one can see another player\'s submission.',
  'Once everyone submits, the app shuffles all entries.',
  'Read the anonymous roasts aloud.',
  'Vote for the funniest roast.',
  'The author with the most votes earns points.'
];

export default function AnonymousRoastBattleRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();

  useEffect(() => {
    animate();
  }, []);

  return (
    <LinearGradient colors={[roastPalette.dark, roastPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Animated.View style={animatedStyle}>
            <Text style={styles.title}>ANONYMOUS ROAST BATTLE</Text>
            <Text style={styles.subtitle}>Everyone has something to say. Nobody gets caught!</Text>
            <View style={styles.card}>
              {rules.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
              <Text style={styles.meta}>Minimum players: 3</Text>
              <Text style={styles.meta}>Default rounds: 5 · maximum 20</Text>
              <Text style={styles.meta}>One submission and one vote per player each round.</Text>
              <Text style={styles.meta}>Styles: Friendly, Savage, and Uncensored 18+.</Text>
              <Text style={styles.house}>
                Keep it clever. No slurs, threats, or attacks about identity, body, health, or trauma.
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable style={styles.primary} onPress={() => router.push('/anonymous-roast-battle-setup' as never)}>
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
    color: roastPalette.yellow,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    marginVertical: theme.spacing.md
  },
  card: {
    backgroundColor: roastPalette.card,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    padding: theme.spacing.md
  },
  ruleRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.sm
  },
  ruleNumber: {
    color: roastPalette.gold,
    fontWeight: '900',
    width: 24
  },
  ruleText: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 16,
    lineHeight: 22
  },
  meta: {
    color: 'rgba(255,255,255,0.86)',
    marginTop: theme.spacing.sm
  },
  house: {
    color: roastPalette.yellow,
    marginTop: theme.spacing.md,
    fontWeight: '700'
  },
  footer: {
    padding: theme.spacing.lg
  },
  primary: {
    backgroundColor: roastPalette.yellow,
    borderRadius: 999,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryText: {
    color: roastPalette.ink,
    fontWeight: '900',
    fontSize: 18
  }
});
