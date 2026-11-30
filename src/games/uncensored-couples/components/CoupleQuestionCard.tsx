import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { springConfig } from '../../../systems/AnimationPresets';
import { theme } from '../../../systems/ThemeSystem';
import { CoupleDifficulty, DIFFICULTY_LABELS } from '../engine/CouplesMatchTypes';
import { couplesPalette } from '../palette';

interface CoupleQuestionCardProps {
  index: number;
  total: number;
  category: string;
  difficulty: CoupleDifficulty;
  prompt: string;
  children: React.ReactNode;
}

const CoupleQuestionCard: React.FC<CoupleQuestionCardProps> = ({
  index,
  total,
  category,
  difficulty,
  prompt,
  children
}) => {
  const translateY = useSharedValue(48);
  const scale = useSharedValue(0.96);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withSpring(0, springConfig);
    scale.value = withSpring(1, springConfig);
    opacity.value = withTiming(1, { duration: 220 });
  }, [opacity, prompt, scale, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }]
  }));

  return (
    <Animated.View style={[styles.card, animatedStyle]}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${((index + 1) / total) * 100}%` }]} />
      </View>
      <Text style={styles.meta}>
        {index + 1} / {total}  ·  {DIFFICULTY_LABELS[difficulty]}
      </Text>
      <Text style={styles.category}>{category}</Text>
      <Text style={styles.prompt}>{prompt}</Text>
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: couplesPalette.card,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 2,
    borderColor: couplesPalette.white,
    padding: theme.spacing.lg,
    shadowColor: couplesPalette.deep,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
    marginBottom: theme.spacing.md
  },
  progressFill: {
    height: '100%',
    backgroundColor: couplesPalette.yellow
  },
  meta: {
    color: couplesPalette.yellow,
    fontWeight: '800',
    marginBottom: theme.spacing.xs
  },
  category: {
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '700',
    letterSpacing: 1,
    fontSize: 12,
    marginBottom: theme.spacing.sm
  },
  prompt: {
    color: couplesPalette.white,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '800',
    marginBottom: theme.spacing.lg
  }
});

export default CoupleQuestionCard;
