import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  DEFAULT_ROUNDS,
  MAX_ROUNDS,
  MIN_ROUNDS
} from '../src/games/love-language-showdown/ShowdownUtils';
import { showdownPalette } from '../src/games/love-language-showdown/palette';
import { theme } from '../src/systems/ThemeSystem';

export default function LoveLanguageShowdownSetupScreen() {
  const router = useRouter();
  const [partnerA, setPartnerA] = useState('');
  const [partnerB, setPartnerB] = useState('');
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);

  const start = () => {
    const first = partnerA.trim();
    const second = partnerB.trim();
    if (!first || !second) {
      Alert.alert('Names needed', 'Enter both partners.');
      return;
    }
    if (first.toLowerCase() === second.toLowerCase()) {
      Alert.alert('Different names', 'The two partners need different names.');
      return;
    }
    router.push({
      pathname: '/love-language-showdown',
      params: {
        partnerA: first,
        partnerB: second,
        rounds: String(rounds)
      }
    } as never);
  };

  return (
    <LinearGradient colors={[showdownPalette.dark, showdownPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Text style={styles.title}>Partners</Text>
          <Text style={styles.subtitle}>Two people, one phone. Each pick stays hidden until you compare.</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Partner A</Text>
            <TextInput
              value={partnerA}
              onChangeText={setPartnerA}
              placeholder="First name"
              placeholderTextColor="rgba(255,255,255,0.45)"
              style={styles.input}
            />
            <Text style={styles.label}>Partner B</Text>
            <TextInput
              value={partnerB}
              onChangeText={setPartnerB}
              placeholder="Second name"
              placeholderTextColor="rgba(255,255,255,0.45)"
              style={styles.input}
            />
          </View>
          <View style={styles.card}>
            <View style={styles.stepper}>
              <Text style={styles.section}>Scenarios</Text>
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
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable style={styles.start} onPress={start}>
            <Text style={styles.startText}>Start Game</Text>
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
  subtitle: { color: 'rgba(255,255,255,0.86)', marginBottom: theme.spacing.lg },
  card: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  label: { color: showdownPalette.gold, fontWeight: '800', marginBottom: theme.spacing.sm },
  section: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  input: {
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.md
  },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepControls: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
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
  start: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  startText: { color: showdownPalette.dark, fontWeight: '800', fontSize: 18 }
});
