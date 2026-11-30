import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming
} from 'react-native-reanimated';
import { roastPalette } from '../palette';

const COLORS = [roastPalette.yellow, roastPalette.gold, '#FFFFFF', roastPalette.green, '#FF8AD8'];

function Piece({ index }: { index: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(index * 28, withTiming(1, { duration: 1400 }));
  }, [index, progress]);

  const style = useAnimatedStyle(() => {
    const direction = index % 2 === 0 ? 1 : -1;
    return {
      opacity: 1 - progress.value,
      transform: [
        { translateX: direction * ((index % 8) + 1) * 18 * progress.value },
        { translateY: -30 + progress.value * 260 },
        { rotate: `${progress.value * 200}deg` }
      ]
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        style,
        { backgroundColor: COLORS[index % COLORS.length] }
      ]}
    />
  );
}

const ConfettiBurst: React.FC<{ count?: number }> = ({ count = 22 }) => (
  <View pointerEvents="none" style={styles.fill}>
    {Array.from({ length: count }, (_, index) => (
      <Piece key={index} index={index} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject
  },
  piece: {
    position: 'absolute',
    left: '50%',
    top: 36,
    width: 8,
    height: 12,
    borderRadius: 2,
    marginLeft: -4
  }
});

export default ConfettiBurst;
