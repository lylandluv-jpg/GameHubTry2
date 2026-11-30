import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { springConfig } from '../../../systems/AnimationPresets';
import { couplesPalette } from '../palette';

const SIZE = 220;
const STROKE = 16;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface CompatibilityMeterProps {
  percentage: number | null;
  crowned?: boolean;
}

const CompatibilityMeter: React.FC<CompatibilityMeterProps> = ({
  percentage,
  crowned = false
}) => {
  const progress = useSharedValue(0);
  const glow = useSharedValue(1);
  const crown = useSharedValue(0);
  const counted = useSharedValue(0);
  const active = useSharedValue(percentage === null ? 0 : 1);
  const [label, setLabel] = useState(percentage === null ? '—' : '0%');
  const target = percentage ?? 0;

  useEffect(() => {
    progress.value = 0;
    counted.value = 0;
    active.value = percentage === null ? 0 : 1;
    if (percentage === null) {
      setLabel('—');
    } else {
      setLabel('0%');
      progress.value = withTiming(target / 100, { duration: 1200 });
      counted.value = withTiming(target, { duration: 1200 });
    }
    glow.value = withRepeat(
      withSequence(withTiming(1.06, { duration: 700 }), withTiming(1, { duration: 700 })),
      -1,
      false
    );
    if (crowned) {
      crown.value = withSpring(1, springConfig);
    }
    return () => {
      cancelAnimation(glow);
      cancelAnimation(progress);
      cancelAnimation(counted);
    };
  }, [active, counted, crowned, crown, glow, percentage, progress, target]);

  useAnimatedReaction(
    () => (active.value === 0 ? -1 : Math.round(counted.value)),
    (current, previous) => {
      if (current === previous) {
        return;
      }
      if (current < 0) {
        runOnJS(setLabel)('—');
        return;
      }
      runOnJS(setLabel)(`${current}%`);
    }
  );

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - progress.value)
  }));

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glow.value }]
  }));

  const crownStyle = useAnimatedStyle(() => ({
    opacity: crown.value,
    transform: [{ scale: crown.value }, { rotate: `${(1 - crown.value) * -12}deg` }]
  }));

  return (
    <View style={styles.wrap}>
      {crowned ? <Animated.Text style={[styles.crown, crownStyle]}>♛</Animated.Text> : null}
      <Animated.View style={[styles.ring, glowStyle]}>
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
            stroke={couplesPalette.yellow}
            strokeWidth={STROKE}
            fill="transparent"
            strokeLinecap="round"
            strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            animatedProps={ringProps}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        </Svg>
        <View pointerEvents="none" style={styles.labelWrap}>
          <Text style={styles.digits}>{label}</Text>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: SIZE
  },
  crown: {
    color: couplesPalette.gold,
    fontSize: 42,
    marginBottom: 4
  },
  ring: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center'
  },
  labelWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center'
  },
  digits: {
    color: couplesPalette.white,
    fontSize: 48,
    fontWeight: '900',
    textAlign: 'center'
  }
});

export default CompatibilityMeter;
