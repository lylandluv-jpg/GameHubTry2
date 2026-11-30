import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { rapidPalette } from '../palette';
import { displaySeconds, timerBand } from '../RapidFireUtils';

const SIZE = 210;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const COLORS = {
  green: rapidPalette.green,
  yellow: rapidPalette.yellow,
  red: rapidPalette.red
};

interface CountdownTimerProps {
  duration: number;
  remaining: number;
}

const CountdownTimer: React.FC<CountdownTimerProps> = ({ duration, remaining }) => {
  const progress = useSharedValue(1);
  const pulse = useSharedValue(1);
  const band = timerBand(remaining);
  const seconds = displaySeconds(remaining);

  useEffect(() => {
    const safeDuration = duration <= 0 ? 1 : duration;
    progress.value = Math.min(1, Math.max(0, remaining / safeDuration));
  }, [duration, progress, remaining]);

  useEffect(() => {
    if (band === 'green') {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withTiming(band === 'red' ? 1.12 : 1.05, { duration: band === 'red' ? 180 : 320 }),
      -1,
      true
    );
    return () => cancelAnimation(pulse);
  }, [band, pulse]);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - progress.value)
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }]
  }));

  return (
    <Animated.View style={[styles.wrap, pulseStyle]}>
      <Svg width={SIZE} height={SIZE}>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke="rgba(255,255,255,0.18)"
          strokeWidth={STROKE}
          fill="transparent"
        />
        <AnimatedCircle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={COLORS[band]}
          strokeWidth={STROKE}
          fill="transparent"
          strokeLinecap="round"
          strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          animatedProps={ringProps}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </Svg>
      <View style={styles.label}>
        <Text style={[styles.digits, { color: COLORS[band] }]}>{seconds}</Text>
        <Text style={styles.caption}>SECONDS</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center'
  },
  label: {
    position: 'absolute',
    alignItems: 'center'
  },
  digits: {
    fontSize: 72,
    fontWeight: '900',
    lineHeight: 76
  },
  caption: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 1.5,
    fontSize: 12
  }
});

export default CountdownTimer;
