import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import { rapidPalette } from '../palette';

interface ResultOverlayProps {
  timerExpired: boolean;
  promptText: string;
  onValid: () => void;
  onInvalid: () => void;
}

const ResultOverlay: React.FC<ResultOverlayProps> = ({
  timerExpired,
  promptText,
  onValid,
  onInvalid
}) => {
  const shake = useSharedValue(0);

  useEffect(() => {
    if (!timerExpired) {
      shake.value = 0;
      return;
    }
    shake.value = withRepeat(
      withSequence(withTiming(8, { duration: 40 }), withTiming(-8, { duration: 40 }), withTiming(0, { duration: 40 })),
      4,
      false
    );
  }, [shake, timerExpired]);

  const titleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }]
  }));

  return (
    <View style={styles.fill}>
      <Animated.Text style={[styles.title, titleStyle, timerExpired ? styles.fail : styles.ask]}>
        {timerExpired ? "TIME'S UP!" : 'DID THEY MAKE IT?'}
      </Animated.Text>
      <Text style={styles.body}>
        {timerExpired
          ? 'Too slow — unless the group heard three valid answers in time.'
          : 'The group decides. The timer never awards points by itself.'}
      </Text>
      <Text style={styles.prompt}>{promptText}</Text>
      <Pressable style={styles.valid} onPress={onValid}>
        <Text style={styles.validText}>VALID · AWARD POINTS</Text>
      </Pressable>
      <Pressable style={styles.invalid} onPress={onInvalid}>
        <Text style={styles.invalidText}>INVALID · NO POINTS</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    justifyContent: 'center',
    padding: 24
  },
  title: {
    fontSize: 42,
    fontWeight: '900',
    textAlign: 'center'
  },
  fail: {
    color: rapidPalette.red
  },
  ask: {
    color: rapidPalette.yellow
  },
  body: {
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 12,
    fontSize: 16,
    lineHeight: 22
  },
  prompt: {
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    marginVertical: 22,
    fontSize: 18,
    fontWeight: '700'
  },
  valid: {
    backgroundColor: rapidPalette.green,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12
  },
  validText: {
    color: '#06210F',
    fontWeight: '900',
    fontSize: 16
  },
  invalid: {
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: rapidPalette.red
  },
  invalidText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16
  }
});

export default ResultOverlay;
