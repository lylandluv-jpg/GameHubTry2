import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ridePalette } from '../src/games/ride-the-bus/palette';
import {
  DEFAULT_RIDES,
  MAX_RIDES,
  MIN_RIDES,
  RIDE_RULES
} from '../src/games/ride-the-bus/RideUtils';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';

export default function RideRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();
  const [rides, setRides] = useState(DEFAULT_RIDES);

  useEffect(() => {
    animate();
  }, []);

  return (
    <LinearGradient colors={[ridePalette.dark, ridePalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Animated.View style={animatedStyle}>
            <Text style={styles.title}>RIDE THE BUS</Text>
            <Text style={styles.subtitle}>
              A short card run. Red or black, higher or lower, inside or outside, then the suit.
            </Text>
            <View style={styles.card}>
              {RIDE_RULES.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
              <Text style={styles.meta}>One player, or up to 8 passing one phone. Ace is high.</Text>
            </View>
            <View style={styles.stepper}>
              <Text style={styles.section}>Rides</Text>
              <View style={styles.stepControls}>
                <Pressable style={styles.step} onPress={() => setRides(value => Math.max(MIN_RIDES, value - 1))}>
                  <Text style={styles.stepText}>-</Text>
                </Pressable>
                <Text style={styles.roundCount}>{rides}</Text>
                <Pressable style={styles.step} onPress={() => setRides(value => Math.min(MAX_RIDES, value + 1))}>
                  <Text style={styles.stepText}>+</Text>
                </Pressable>
              </View>
            </View>
            <Text style={styles.note}>One ride is the whole game for a solo run. Add a ride for each person if the phone is going around.</Text>
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable
            style={styles.primary}
            onPress={() => router.push({
              pathname: '/ride-the-bus-setup',
              params: { rides: String(rides) }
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
  ruleNumber: { color: ridePalette.gold, fontWeight: '800', width: 24 },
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
  stepText: { color: ridePalette.ink, fontSize: 22, fontWeight: '800' },
  roundCount: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', minWidth: 24, textAlign: 'center' },
  note: { color: 'rgba(255,255,255,0.75)', marginTop: theme.spacing.md },
  footer: { padding: theme.spacing.lg },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  primaryText: { color: ridePalette.ink, fontWeight: '800', fontSize: 16 }
});
