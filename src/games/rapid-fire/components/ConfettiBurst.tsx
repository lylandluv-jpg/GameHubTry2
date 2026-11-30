import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming
} from 'react-native-reanimated';
import { rapidPalette } from '../palette';

const COLORS = [rapidPalette.yellow, rapidPalette.gold, '#FFFFFF', rapidPalette.green, '#FF8AD8'];

function Piece({ index, mode }: { index: number; mode: 'success' | 'winner' }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(index * 22, withTiming(1, { duration: mode === 'winner' ? 1400 : 800 }));
  }, [index, mode, progress]);

  const style = useAnimatedStyle(() => {
    const direction = index % 2 === 0 ? 1 : -1;
    const distance = mode === 'winner' ? 170 : 90;
    return {
      opacity: 1 - progress.value,
      transform: [
        { translateX: direction * ((index % 8) + 1) * (distance / 8) * progress.value },
        { translateY: -30 + progress.value * (mode === 'winner' ? 320 : 140) },
        { rotate: `${progress.value * 220}deg` }
      ]
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        style,
        { backgroundColor: COLORS[index % COLORS.length], left: '50%' }
      ]}
    />
  );
}

const ConfettiBurst: React.FC<{ mode?: 'success' | 'winner' }> = ({ mode = 'success' }) => (
  <View pointerEvents="none" style={styles.fill}>
    {Array.from({ length: mode === 'winner' ? 22 : 14 }, (_, index) => (
      <Piece key={`${mode}-${index}`} index={index} mode={mode} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject
  },
  piece: {
    position: 'absolute',
    width: 8,
    height: 12,
    borderRadius: 2,
    marginLeft: -4,
    top: 40
  }
});

export default ConfettiBurst;
