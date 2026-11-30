import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from 'react-native-reanimated';
import { theme } from '../../../systems/ThemeSystem';
import { roastPalette } from '../palette';

interface PlayerHandoffProps {
  eyebrow: string;
  name: string;
  subtitle: string;
  detail?: string;
  buttonLabel: string;
  onReady: () => void;
}

const PlayerHandoff: React.FC<PlayerHandoffProps> = ({
  eyebrow,
  name,
  subtitle,
  detail,
  buttonLabel,
  onReady
}) => {
  const scale = useSharedValue(0.86);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 140 });
  }, [name, scale]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }));

  return (
    <View style={styles.fill}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Animated.View style={[styles.card, cardStyle]}>
        <Text style={styles.name}>{name}</Text>
      </Animated.View>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      <Pressable style={styles.button} onPress={onReady}>
        <Text style={styles.buttonText}>{buttonLabel}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg
  },
  eyebrow: {
    color: roastPalette.yellow,
    fontWeight: '800',
    letterSpacing: 1.4,
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  card: {
    backgroundColor: roastPalette.card,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg
  },
  name: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '900',
    textAlign: 'center'
  },
  subtitle: {
    color: '#FFFFFF',
    fontSize: 18,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
    lineHeight: 26
  },
  detail: {
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
    marginTop: theme.spacing.sm
  },
  button: {
    marginTop: theme.spacing.xl,
    backgroundColor: roastPalette.yellow,
    borderRadius: 999,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center'
  },
  buttonText: {
    color: roastPalette.ink,
    fontWeight: '900',
    fontSize: 18
  }
});

export default PlayerHandoff;
