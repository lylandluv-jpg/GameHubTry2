import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming
} from 'react-native-reanimated';
import { couplesPalette } from '../palette';

const COLORS = [
  couplesPalette.yellow,
  couplesPalette.gold,
  couplesPalette.white,
  couplesPalette.green,
  '#FF8AD8'
];

function Piece({ index, gold }: { index: number; gold: boolean }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(index * 28, withTiming(1, { duration: gold ? 1300 : 800 }));
  }, [gold, index, progress]);

  const style = useAnimatedStyle(() => {
    const direction = index % 2 === 0 ? 1 : -1;
    return {
      opacity: 1 - progress.value,
      transform: [
        { translateX: direction * ((index % 6) + 1) * 18 * progress.value },
        { translateY: -20 + progress.value * (gold ? 220 : 90) },
        { rotate: `${progress.value * 160}deg` },
        { scale: gold ? 1.15 : 1 }
      ]
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        style,
        { backgroundColor: COLORS[index % COLORS.length], left: `${8 + (index * 7) % 80}%` }
      ]}
    />
  );
}

const ConfettiBurst: React.FC<{ gold?: boolean; count?: number }> = ({
  gold = false,
  count = 16
}) => (
  <View pointerEvents="none" style={styles.fill}>
    {Array.from({ length: count }, (_, index) => (
      <Piece key={`${gold ? 'gold' : 'burst'}-${index}`} index={index} gold={gold} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden'
  },
  piece: {
    position: 'absolute',
    top: 12,
    width: 8,
    height: 12,
    borderRadius: 2
  }
});

export default ConfettiBurst;
