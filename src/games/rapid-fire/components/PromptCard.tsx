import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import { rapidPalette } from '../palette';

interface PromptCardProps {
  text: string;
  category: string;
  doublePoints: boolean;
  urgent: boolean;
}

const PromptCard: React.FC<PromptCardProps> = ({ text, category, doublePoints, urgent }) => {
  const shake = useSharedValue(0);

  useEffect(() => {
    if (!urgent) {
      shake.value = 0;
      return;
    }
    shake.value = withRepeat(
      withSequence(
        withTiming(7, { duration: 45 }),
        withTiming(-7, { duration: 45 }),
        withTiming(0, { duration: 45 })
      ),
      -1,
      false
    );
  }, [shake, urgent]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }, { scale: urgent ? 1.02 : 1 }]
  }));

  return (
    <Animated.View entering={FadeInDown.duration(420)} style={style}>
      <LinearGradient colors={['#7A22D4', '#4A0E86']} style={styles.card}>
        <View style={styles.topRow}>
          <Text style={styles.kicker}>NAME 3 THINGS</Text>
          {doublePoints ? <Text style={styles.badge}>DOUBLE POINTS</Text> : null}
        </View>
        <Text style={styles.category}>{category}</Text>
        <Text style={styles.prompt}>{text}</Text>
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    padding: 22,
    borderWidth: 2,
    borderColor: 'rgba(253,253,78,0.55)',
    minHeight: 180,
    justifyContent: 'center'
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8
  },
  kicker: {
    color: rapidPalette.yellow,
    fontWeight: '900',
    letterSpacing: 1.4,
    fontSize: 13
  },
  badge: {
    backgroundColor: rapidPalette.yellow,
    color: '#000000',
    fontWeight: '900',
    fontSize: 11,
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  category: {
    color: 'rgba(255,255,255,0.7)',
    marginTop: 12,
    fontWeight: '700',
    letterSpacing: 1
  },
  prompt: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    marginTop: 8
  }
});

export default PromptCard;
