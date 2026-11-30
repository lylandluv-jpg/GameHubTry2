import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';
import { matchingPalette } from '../src/games/matching-tiles/palette';

const rules = [
  'Players take turns flipping two tiles.',
  'Find two matching tiles to unlock a challenge.',
  'The player who finds the match can perform the challenge or assign it to someone else.',
  'Complete or skip the challenge. Skipping has no penalty.',
  'Matching tiles stay revealed.',
  'The player with the most matching pairs wins. Ties share the win.'
];

export default function MatchingTilesRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();

  useEffect(() => {
    animate();
  }, []);

  return (
    <LinearGradient colors={[matchingPalette.dark, matchingPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Animated.View style={animatedStyle}>
            <Text style={styles.title}>MATCHING TILES</Text>
            <Text style={styles.subtitle}>Find a match. Unlock a challenge.</Text>
            <Text style={styles.notice}>Adults 18+ only. Every challenge is optional and consensual.</Text>
            <View style={styles.card}>
              <Text style={styles.meta}>Minimum players: 2</Text>
              {rules.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable
            style={styles.primary}
            onPress={() => router.push('/matching-tiles-setup' as never)}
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
    ...theme.typography.h1,
    color: '#FFFFFF',
    textAlign: 'center'
  },
  subtitle: {
    ...theme.typography.body,
    color: matchingPalette.yellow,
    textAlign: 'center',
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
    borderWidth: 1,
    borderColor: matchingPalette.gold,
    padding: theme.spacing.lg
  },
  meta: {
    color: matchingPalette.gold,
    fontWeight: '800',
    marginBottom: theme.spacing.md
  },
  ruleRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.md
  },
  ruleNumber: {
    color: matchingPalette.yellow,
    fontWeight: '800',
    width: 24
  },
  ruleText: {
    ...theme.typography.body,
    color: '#FFFFFF',
    flex: 1
  },
  footer: {
    padding: theme.spacing.lg
  },
  primary: {
    backgroundColor: matchingPalette.yellow,
    borderRadius: 999,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryText: {
    color: matchingPalette.ink,
    fontWeight: '900',
    fontSize: 18
  }
});
