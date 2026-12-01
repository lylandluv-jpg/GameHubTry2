import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scatterPalette } from '../src/games/spicy-scattergories/palette';
import { DEFAULT_ROUNDS, MAX_ROUNDS, MIN_ROUNDS, SCATTER_RULES } from '../src/games/spicy-scattergories/ScatterUtils';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';

export default function SpicyScattergoriesRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);
  useEffect(() => { animate(); }, []);

  return (
    <LinearGradient colors={[scatterPalette.dark, scatterPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable onPress={() => router.back()}><Text style={styles.back}>Back</Text></Pressable>
          <Animated.View style={animatedStyle}>
            <Text style={styles.title}>SPICY SCATTERGORIES</Text>
            <Text style={styles.subtitle}>One letter. One messy category. Unique answers win.</Text>
            <View style={styles.card}>
              {SCATTER_RULES.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
            </View>
            <View style={styles.stepper}>
              <Text style={styles.section}>Rounds</Text>
              <View style={styles.stepControls}>
                <Pressable style={styles.step} onPress={() => setRounds(value => Math.max(MIN_ROUNDS, value - 1))}><Text style={styles.stepText}>-</Text></Pressable>
                <Text style={styles.roundCount}>{rounds}</Text>
                <Pressable style={styles.step} onPress={() => setRounds(value => Math.min(MAX_ROUNDS, value + 1))}><Text style={styles.stepText}>+</Text></Pressable>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable style={styles.primary} onPress={() => router.push({ pathname: '/spicy-scattergories-setup', params: { rounds: String(rounds) } } as never)}>
            <Text style={styles.primaryText}>Next</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 }, content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  back: { color: '#FFF', fontWeight: '700', marginBottom: theme.spacing.md },
  title: { ...theme.typography.h1, color: '#FFF' },
  subtitle: { color: 'rgba(255,255,255,0.86)', marginBottom: theme.spacing.lg, fontSize: 16, lineHeight: 24 },
  card: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: theme.borderRadius.lg, padding: theme.spacing.lg, marginBottom: theme.spacing.lg },
  ruleRow: { flexDirection: 'row', marginBottom: theme.spacing.sm },
  ruleNumber: { color: scatterPalette.gold, fontWeight: '800', width: 24 },
  ruleText: { color: '#FFF', flex: 1, lineHeight: 22 },
  section: { color: '#FFF', fontWeight: '800', fontSize: 18 },
  stepper: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepControls: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  step: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  stepText: { color: scatterPalette.ink, fontSize: 22, fontWeight: '800' },
  roundCount: { color: '#FFF', fontSize: 22, fontWeight: '800', minWidth: 24, textAlign: 'center' },
  footer: { padding: theme.spacing.lg },
  primary: { backgroundColor: '#FFF', borderRadius: theme.borderRadius.md, paddingVertical: theme.spacing.md, alignItems: 'center' },
  primaryText: { color: scatterPalette.ink, fontWeight: '800', fontSize: 16 }
});
