import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { springConfig } from '../../../systems/AnimationPresets';
import { Tile as TileModel } from '../MatchingTilesTypes';
import { matchingPalette } from '../palette';

type TileFeedback = 'none' | 'selected' | 'match' | 'mismatch';

interface TileCardProps {
  tile: TileModel;
  size: number;
  faceUp: boolean;
  feedback: TileFeedback;
  disabled: boolean;
  onPress: (tileId: string) => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function Spark({ index, active }: { index: number; active: boolean }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    if (active) {
      progress.value = withTiming(1, { duration: 520 });
    }
  }, [active, progress]);

  const style = useAnimatedStyle(() => {
    const angle = (Math.PI * 2 * index) / 6;
    const distance = 18 + progress.value * 28;
    return {
      opacity: active ? 1 - progress.value : 0,
      transform: [
        { translateX: Math.cos(angle) * distance },
        { translateY: Math.sin(angle) * distance },
        { scale: 0.6 + progress.value }
      ]
    };
  });

  return <Animated.View style={[styles.spark, style]} />;
}

const TileCard: React.FC<TileCardProps> = ({
  tile,
  size,
  faceUp,
  feedback,
  disabled,
  onPress
}) => {
  const spin = useSharedValue(faceUp ? 180 : 0);
  const scale = useSharedValue(1);
  const shake = useSharedValue(0);

  useEffect(() => {
    spin.value = withTiming(faceUp ? 180 : 0, { duration: 420 });
  }, [faceUp, spin]);

  useEffect(() => {
    const lifted = feedback === 'selected' || feedback === 'match';
    scale.value = withSpring(lifted ? 1.05 : 1, springConfig);
  }, [feedback, scale]);

  useEffect(() => {
    if (feedback !== 'mismatch') {
      return;
    }
    shake.value = withSequence(
      withTiming(-7, { duration: 45 }),
      withTiming(7, { duration: 45 }),
      withTiming(-4, { duration: 40 }),
      withTiming(0, { duration: 40 })
    );
  }, [feedback, shake]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shake.value },
      { scale: scale.value }
    ]
  }));

  const backStyle = useAnimatedStyle(() => ({
    opacity: interpolate(spin.value, [0, 89, 90, 180], [1, 1, 0, 0]),
    transform: [
      { perspective: 900 },
      { rotateY: `${spin.value}deg` }
    ]
  }));

  const frontStyle = useAnimatedStyle(() => ({
    opacity: interpolate(spin.value, [0, 89, 90, 180], [0, 0, 1, 1]),
    transform: [
      { perspective: 900 },
      { rotateY: `${interpolate(spin.value, [0, 180], [180, 360])}deg` }
    ]
  }));

  const glow = feedback === 'match'
    ? matchingPalette.green
    : feedback === 'mismatch'
      ? matchingPalette.red
      : feedback === 'selected'
        ? '#E6C4FF'
        : 'rgba(245, 193, 108, 0.35)';

  return (
    <AnimatedPressable
      disabled={disabled}
      onPress={() => onPress(tile.id)}
      style={[
        styles.press,
        { width: size, height: size * 1.18 },
        cardStyle
      ]}
    >
      <View style={[styles.glow, { borderColor: glow, shadowColor: glow }]}>
        <Animated.View style={[styles.face, styles.back, backStyle]}>
          <Text style={styles.mark}>?</Text>
        </Animated.View>
        <Animated.View style={[styles.face, styles.front, frontStyle]}>
          <Text style={styles.symbol}>{tile.symbol}</Text>
          {feedback === 'match' && (
            <View style={styles.sparks} pointerEvents="none">
              {Array.from({ length: 6 }, (_, index) => (
                <Spark key={index} index={index} active />
              ))}
            </View>
          )}
        </Animated.View>
      </View>
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  press: {
    marginBottom: 0
  },
  glow: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5
  },
  face: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
    borderRadius: 14
  },
  back: {
    backgroundColor: matchingPalette.dark
  },
  front: {
    backgroundColor: '#6D22B8'
  },
  mark: {
    color: matchingPalette.gold,
    fontSize: 32,
    fontWeight: '800'
  },
  symbol: {
    fontSize: 34
  },
  sparks: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center'
  },
  spark: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: matchingPalette.green
  }
});

export default TileCard;
