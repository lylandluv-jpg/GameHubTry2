import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { theme } from '../../../systems/ThemeSystem';
import { AnonymousRevealEntry } from '../engine/RoastTypes';
import { roastPalette } from '../palette';

interface AnonymousRoastCardProps {
  entry: AnonymousRevealEntry;
  index: number;
  total: number;
  heated: boolean;
  onNext: () => void;
  onPrevious: () => void;
}

const AnonymousRoastCard: React.FC<AnonymousRoastCardProps> = ({
  entry,
  index,
  total,
  heated,
  onNext,
  onPrevious
}) => {
  const flip = useSharedValue(0);
  const text = useSharedValue(0);
  const drag = useSharedValue(0);
  const flash = useSharedValue(0);
  const canGoBack = index > 0;
  const isLast = index >= total - 1;

  useEffect(() => {
    flip.value = 0;
    text.value = 0;
    drag.value = 0;
    flip.value = withSpring(1, { damping: 14, stiffness: 120 });
    text.value = withTiming(1, { duration: 420 });
    if (heated) {
      flash.value = withSequence(
        withTiming(0.45, { duration: 120 }),
        withTiming(0, { duration: 420 })
      );
    }
  }, [drag, entry.anonymousId, flash, flip, heated, text]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: interpolate(flip.value, [0, 1], [0.2, 1]),
    transform: [
      { perspective: 900 },
      { rotateY: `${interpolate(flip.value, [0, 1], [88, 0])}deg` },
      { translateX: drag.value },
      { scale: interpolate(flip.value, [0, 1], [0.92, 1]) }
    ]
  }));

  const copyStyle = useAnimatedStyle(() => ({
    opacity: text.value
  }));

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flash.value
  }));

  const pan = Gesture.Pan()
    .activeOffsetX([-24, 24])
    .onUpdate(event => {
      drag.value = event.translationX;
    })
    .onEnd(event => {
      if (event.translationX <= -80) {
        drag.value = withTiming(-420, { duration: 180 }, finished => {
          if (finished) {
            runOnJS(onNext)();
          }
        });
        return;
      }
      if (event.translationX >= 80 && canGoBack) {
        drag.value = withTiming(420, { duration: 180 }, finished => {
          if (finished) {
            runOnJS(onPrevious)();
          }
        });
        return;
      }
      drag.value = withSpring(0);
    });

  return (
    <View style={styles.wrap}>
      <Text style={styles.progress}>ROAST {index + 1} / {total}</Text>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.card, cardStyle]}>
          <Animated.View pointerEvents="none" style={[styles.flash, flashStyle]} />
          <Text style={styles.label}>ANONYMOUS ROAST #{entry.displayOrder}</Text>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            <Animated.Text style={[styles.copy, copyStyle]}>{entry.content}</Animated.Text>
          </ScrollView>
          <Text style={styles.hint}>Swipe left for the next roast</Text>
        </Animated.View>
      </GestureDetector>
      <View style={styles.row}>
        <Pressable style={[styles.secondary, !canGoBack && styles.disabled]} onPress={onPrevious} disabled={!canGoBack}>
          <Text style={styles.secondaryText}>PREVIOUS</Text>
        </Pressable>
        <Pressable style={styles.primary} onPress={onNext}>
          <Text style={styles.primaryText}>{isLast ? 'START VOTING' : 'NEXT ROAST'}</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    padding: theme.spacing.lg
  },
  progress: {
    color: roastPalette.yellow,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  card: {
    flex: 1,
    backgroundColor: roastPalette.card,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    padding: theme.spacing.lg,
    shadowColor: roastPalette.gold,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
    overflow: 'hidden'
  },
  flash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: roastPalette.red
  },
  label: {
    color: roastPalette.gold,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center'
  },
  scroll: {
    flex: 1,
    marginTop: theme.spacing.md
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center'
  },
  copy: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 34,
    textAlign: 'center'
  },
  hint: {
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'center',
    marginTop: theme.spacing.md
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md
  },
  primary: {
    flex: 1.4,
    backgroundColor: roastPalette.yellow,
    borderRadius: 999,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryText: {
    color: roastPalette.ink,
    fontWeight: '900'
  },
  secondary: {
    flex: 1,
    borderRadius: 999,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF'
  },
  secondaryText: {
    color: '#FFFFFF',
    fontWeight: '800'
  },
  disabled: {
    opacity: 0.35
  }
});

export default AnonymousRoastCard;
