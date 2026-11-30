import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming
} from 'react-native-reanimated';
import { matchingPalette } from '../palette';

const COLORS = [matchingPalette.yellow, matchingPalette.gold, '#FFFFFF', matchingPalette.green, '#FF8AD8'];

function Piece({ index, mode }: { index: number; mode: 'winner' | 'match' }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(index * 24, withTiming(1, { duration: mode === 'winner' ? 1400 : 700 }));
  }, [index, mode, progress]);

  const style = useAnimatedStyle(() => {
    const spread = mode === 'winner' ? 160 : 70;
    const direction = index % 2 === 0 ? 1 : -1;
    const x = direction * ((index % 7) + 1) * (spread / 7) * progress.value;
    const y = mode === 'winner'
      ? -40 + progress.value * 280
      : -10 - progress.value * 50;
    return {
      opacity: 1 - progress.value,
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${progress.value * 180}deg` }
      ]
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        style,
        {
          backgroundColor: COLORS[index % COLORS.length],
          left: '50%',
          top: mode === 'winner' ? 24 : '50%'
        }
      ]}
    />
  );
}

interface ConfettiBurstProps {
  mode?: 'winner' | 'match';
  count?: number;
}

const ConfettiBurst: React.FC<ConfettiBurstProps> = ({
  mode = 'winner',
  count = 18
}) => {
  return (
    <View pointerEvents="none" style={styles.fill}>
      {Array.from({ length: count }, (_, index) => (
        <Piece key={`${mode}-${index}`} index={index} mode={mode} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject
  },
  piece: {
    position: 'absolute',
    width: 8,
    height: 12,
    borderRadius: 2,
    marginLeft: -4
  }
});

export default ConfettiBurst;
