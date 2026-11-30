import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from 'react-native-reanimated';
import { theme } from '../../../systems/ThemeSystem';
import { AnonymousRevealEntry } from '../engine/RoastTypes';
import { roastPalette } from '../palette';

interface VotingCardProps {
  entry: AnonymousRevealEntry;
  selected: boolean;
  onSelect: () => void;
}

const VotingCard: React.FC<VotingCardProps> = ({ entry, selected, onSelect }) => {
  const mark = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    mark.value = withSpring(selected ? 1 : 0, { damping: 10, stiffness: 180 });
  }, [mark, selected]);

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: mark.value }],
    opacity: mark.value
  }));

  return (
    <Pressable style={[styles.card, selected && styles.cardOn]} onPress={onSelect}>
      <View style={styles.top}>
        <Text style={styles.number}>ROAST #{entry.displayOrder}</Text>
        <Animated.View style={[styles.check, checkStyle]}>
          <Text style={styles.checkText}>✓</Text>
        </Animated.View>
      </View>
      <Text style={styles.copy}>{entry.content}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: roastPalette.card,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm
  },
  cardOn: {
    borderColor: roastPalette.yellow
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm
  },
  number: {
    color: roastPalette.gold,
    fontWeight: '900'
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: roastPalette.green,
    alignItems: 'center',
    justifyContent: 'center'
  },
  checkText: {
    color: roastPalette.ink,
    fontWeight: '900'
  },
  copy: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 22
  }
});

export default VotingCard;
