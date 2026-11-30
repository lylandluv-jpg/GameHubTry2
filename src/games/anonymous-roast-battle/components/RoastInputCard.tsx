import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { theme } from '../../../systems/ThemeSystem';
import { roastPalette } from '../palette';

interface RoastInputCardProps {
  guestName: string;
  playerName: string;
  round: number;
  totalRounds: number;
  prompt: string;
  value: string;
  limit: number;
  allowSkip: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onSkip: () => void;
}

const RoastInputCard: React.FC<RoastInputCardProps> = ({
  guestName,
  playerName,
  round,
  totalRounds,
  prompt,
  value,
  limit,
  allowSkip,
  onChange,
  onSubmit,
  onSkip
}) => {
  const rise = useSharedValue(24);
  const focus = useSharedValue(0);
  const press = useSharedValue(1);

  useEffect(() => {
    rise.value = withSpring(0, { damping: 14, stiffness: 140 });
  }, [playerName, rise]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: rise.value }, { scale: press.value }]
  }));

  const inputStyle = useAnimatedStyle(() => ({
    borderColor: focus.value > 0.5 ? roastPalette.yellow : 'rgba(255,255,255,0.35)'
  }));

  return (
    <Animated.View style={[styles.card, cardStyle]}>
      <Text style={styles.round}>ROUND {round} / {totalRounds}</Text>
      <Text style={styles.header}>ROAST {guestName.toUpperCase()}</Text>
      <Text style={styles.private}>Only {playerName} can see this screen.</Text>
      <View style={styles.prompt}>
        <Text style={styles.promptText}>{prompt}</Text>
      </View>
      <Animated.View style={[styles.inputWrap, inputStyle]}>
        <TextInput
          value={value}
          onChangeText={text => onChange(text.slice(0, limit))}
          placeholder="Write your savage masterpiece..."
          placeholderTextColor="rgba(255,255,255,0.4)"
          style={styles.input}
          multiline
          maxLength={limit}
          onFocus={() => {
            focus.value = withTiming(1, { duration: 180 });
          }}
          onBlur={() => {
            focus.value = withTiming(0, { duration: 180 });
          }}
        />
      </Animated.View>
      <Text style={styles.count}>{value.trim().length} / {limit}</Text>
      <Text style={styles.safety}>Tease the habit. Skip slurs, threats, and attacks about identity or health.</Text>
      <Pressable
        style={styles.submit}
        onPress={onSubmit}
        onPressIn={() => {
          press.value = withSpring(0.98);
        }}
        onPressOut={() => {
          press.value = withSpring(1);
        }}
      >
        <Text style={styles.submitText}>SUBMIT ROAST</Text>
      </Pressable>
      {allowSkip ? (
        <Pressable style={styles.skip} onPress={onSkip}>
          <Text style={styles.skipText}>SKIP</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: roastPalette.card,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    padding: theme.spacing.lg
  },
  round: {
    color: roastPalette.gold,
    fontWeight: '800',
    letterSpacing: 1
  },
  header: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    marginTop: theme.spacing.sm
  },
  private: {
    color: 'rgba(255,255,255,0.75)',
    marginTop: 4,
    marginBottom: theme.spacing.md
  },
  prompt: {
    backgroundColor: 'rgba(20, 8, 31, 0.35)',
    borderRadius: 16,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md
  },
  promptText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 26
  },
  inputWrap: {
    borderWidth: 2,
    borderRadius: 18,
    backgroundColor: 'rgba(20, 8, 31, 0.35)'
  },
  input: {
    minHeight: 140,
    color: '#FFFFFF',
    fontSize: 18,
    padding: theme.spacing.md,
    textAlignVertical: 'top'
  },
  count: {
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'right',
    marginTop: 6
  },
  safety: {
    color: 'rgba(255,255,255,0.7)',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md
  },
  submit: {
    backgroundColor: roastPalette.yellow,
    borderRadius: 999,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center'
  },
  submitText: {
    color: roastPalette.ink,
    fontWeight: '900',
    fontSize: 16
  },
  skip: {
    marginTop: theme.spacing.sm,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  skipText: {
    color: '#FFFFFF',
    fontWeight: '800'
  }
});

export default RoastInputCard;
