import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { springConfig } from '../../../systems/AnimationPresets';
import { theme } from '../../../systems/ThemeSystem';
import { couplesPalette } from '../palette';

interface PlayerHandoffProps {
  partnerName: string;
}

const PlayerHandoff: React.FC<PlayerHandoffProps> = ({ partnerName }) => {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.9);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 420 });
    scale.value = withDelay(120, withSpring(1, springConfig));
  }, [opacity, scale]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }]
  }));

  return (
    <View style={styles.wrap}>
      <Text style={styles.kicker}>PASS THE PHONE TO</Text>
      <Animated.Text style={[styles.name, style]}>{partnerName}</Animated.Text>
      <Text style={styles.note}>Partner A, step away! No peeking.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl
  },
  kicker: {
    color: couplesPalette.yellow,
    fontWeight: '800',
    letterSpacing: 1.4
  },
  name: {
    color: couplesPalette.white,
    fontSize: 42,
    lineHeight: 48,
    fontWeight: '900',
    textAlign: 'center',
    marginVertical: theme.spacing.lg
  },
  note: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 18,
    textAlign: 'center'
  }
});

export default PlayerHandoff;
