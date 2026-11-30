import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { springConfig } from '../../../systems/AnimationPresets';
import { theme } from '../../../systems/ThemeSystem';
import { AnswerComparison } from '../engine/CouplesMatchTypes';
import { couplesPalette } from '../palette';
import { personalizeCoupleText } from '../personalize';
import ConfettiBurst from './ConfettiBurst';

interface MatchRevealCardProps {
  index: number;
  total: number;
  comparison: AnswerComparison;
  partnerAName: string;
  partnerBName: string;
  streak: number;
  allowOverride: boolean;
  celebrate?: boolean;
  onOverride: (isMatch: boolean) => void;
}

const MatchRevealCard: React.FC<MatchRevealCardProps> = ({
  index,
  total,
  comparison,
  partnerAName,
  partnerBName,
  streak,
  allowOverride,
  celebrate = true,
  onOverride
}) => {
  const flash = useSharedValue(0);
  const icon = useSharedValue(0);
  const shake = useSharedValue(0);
  const point = useSharedValue(0);

  useEffect(() => {
    flash.value = 0;
    icon.value = 0;
    point.value = 0;
    flash.value = withSequence(withTiming(1, { duration: 140 }), withTiming(0.25, { duration: 280 }));
    icon.value = withSpring(1, springConfig);
    point.value = withSpring(1, springConfig);
    if (!comparison.isMatch && !comparison.skipped) {
      shake.value = withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(-6, { duration: 50 }),
        withTiming(0, { duration: 50 })
      );
    }
  }, [comparison.isMatch, comparison.overridden, comparison.questionId, comparison.skipped, flash, icon, point, shake]);

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flash.value
  }));
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: icon.value }, { translateX: shake.value }]
  }));
  const pointStyle = useAnimatedStyle(() => ({
    opacity: point.value,
    transform: [{ translateY: (1 - point.value) * 16 }, { scale: point.value }]
  }));

  const tone = comparison.skipped ? 'skip' : comparison.isMatch ? 'match' : 'miss';
  const prompt = personalizeCoupleText(comparison.question.text, partnerAName, partnerBName);

  return (
    <View style={styles.card}>
      {celebrate && tone === 'match' ? <ConfettiBurst gold={streak >= 2} /> : null}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.flash,
          flashStyle,
          tone === 'match' ? styles.flashMatch : tone === 'miss' ? styles.flashMiss : styles.flashSkip
        ]}
      />
      <Text style={styles.index}>QUESTION {String(index + 1).padStart(2, '0')} / {total}</Text>
      <Text style={styles.prompt}>{prompt}</Text>
      <Text style={styles.label}>{partnerAName}'s answer</Text>
      <Text style={styles.answer}>{comparison.partnerADisplay ?? 'Skipped'}</Text>
      <Text style={styles.label}>{partnerBName}'s prediction</Text>
      <Text style={styles.answer}>{comparison.partnerBDisplay ?? 'Skipped'}</Text>
      <Animated.Text style={[styles.icon, iconStyle, styles[tone]]}>
        {tone === 'match' ? '✓' : tone === 'miss' ? '✕' : '–'}
      </Animated.Text>
      <Text style={[styles.result, styles[tone]]}>
        {tone === 'match' ? 'MATCH!' : tone === 'miss' ? 'NOT QUITE!' : 'SKIPPED'}
      </Text>
      {tone === 'miss' ? <Text style={styles.reaction}>Okay, we need to talk about that one.</Text> : null}
      {tone === 'match' ? (
        <Animated.Text style={[styles.point, pointStyle]}>+1 POINT</Animated.Text>
      ) : null}
      {streak >= 2 && tone === 'match' ? (
        <Text style={styles.streak}>Gold streak · {streak} in a row</Text>
      ) : null}
      {allowOverride && !comparison.skipped ? (
        <View style={styles.overrideRow}>
          <Pressable style={styles.override} onPress={() => onOverride(true)}>
            <Text style={styles.overrideText}>Count as match</Text>
          </Pressable>
          <Pressable style={styles.override} onPress={() => onOverride(false)}>
            <Text style={styles.overrideText}>Not a match</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: couplesPalette.card,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 2,
    borderColor: couplesPalette.white,
    padding: theme.spacing.lg,
    overflow: 'hidden'
  },
  flash: {
    ...StyleSheet.absoluteFillObject
  },
  flashMatch: {
    backgroundColor: 'rgba(0, 230, 118, 0.28)'
  },
  flashMiss: {
    backgroundColor: 'rgba(255, 75, 92, 0.28)'
  },
  flashSkip: {
    backgroundColor: 'rgba(255,255,255,0.08)'
  },
  index: {
    color: couplesPalette.yellow,
    fontWeight: '800',
    letterSpacing: 1
  },
  prompt: {
    color: couplesPalette.white,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '800',
    marginVertical: theme.spacing.md
  },
  label: {
    color: 'rgba(255,255,255,0.65)',
    fontWeight: '700',
    marginTop: theme.spacing.sm
  },
  answer: {
    color: couplesPalette.white,
    fontSize: 18,
    fontWeight: '700'
  },
  icon: {
    fontSize: 54,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: theme.spacing.md
  },
  result: {
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center'
  },
  match: {
    color: couplesPalette.green
  },
  miss: {
    color: couplesPalette.red
  },
  skip: {
    color: couplesPalette.gold
  },
  reaction: {
    color: couplesPalette.white,
    textAlign: 'center',
    marginTop: theme.spacing.sm
  },
  point: {
    color: couplesPalette.yellow,
    fontWeight: '900',
    fontSize: 22,
    textAlign: 'center',
    marginTop: theme.spacing.sm
  },
  streak: {
    color: couplesPalette.gold,
    textAlign: 'center',
    fontWeight: '800',
    marginTop: theme.spacing.xs
  },
  overrideRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg
  },
  override: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: couplesPalette.white,
    paddingVertical: 10,
    alignItems: 'center'
  },
  overrideText: {
    color: couplesPalette.white,
    fontWeight: '800',
    textAlign: 'center'
  }
});

export default MatchRevealCard;
