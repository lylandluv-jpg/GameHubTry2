import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captionPalette } from '../src/games/caption-this/palette';
import { CAPTION_RULES } from '../src/games/caption-this/CaptionThisUtils';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { theme } from '../src/systems/ThemeSystem';

export default function CaptionThisRulesScreen() {
  const router = useRouter();
  const { animatedStyle, animate } = useFadeIn();

  useEffect(() => {
    animate();
  }, [animate]);

  return (
    <LinearGradient colors={[captionPalette.dark, captionPalette.deep]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>Back</Text>
          </Pressable>
          <Animated.View style={animatedStyle}>
            <Text style={styles.title}>CAPTION THIS</Text>
            <Text style={styles.subtitle}>A scene. A caption. A vote for the best one.</Text>
            <View style={styles.card}>
              {CAPTION_RULES.map((rule, index) => (
                <View key={rule} style={styles.ruleRow}>
                  <Text style={styles.ruleNumber}>{index + 1}.</Text>
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
              <Text style={styles.meta}>3 to 8 players on one phone. Captions are capped at 80 characters.</Text>
              <Text style={styles.house}>Keep it playful. No slurs, and nothing about people who are not in the room.</Text>
            </View>
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable style={styles.primary} onPress={() => router.push('/caption-this-setup' as never)}>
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
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    marginBottom: theme.spacing.lg
  },
  card: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg
  },
  ruleRow: { flexDirection: 'row', marginBottom: theme.spacing.md },
  ruleNumber: { color: captionPalette.gold, fontWeight: '800', width: 24 },
  ruleText: { color: '#FFFFFF', flex: 1, lineHeight: 22 },
  meta: { color: 'rgba(255,255,255,0.8)', marginTop: theme.spacing.sm },
  house: { color: captionPalette.gold, marginTop: theme.spacing.md, lineHeight: 22 },
  footer: { padding: theme.spacing.lg },
  primary: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  primaryText: { color: captionPalette.dark, fontWeight: '800', fontSize: 18 }
});
