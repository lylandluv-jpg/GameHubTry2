import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring
} from 'react-native-reanimated';
import { theme } from '../../../systems/ThemeSystem';
import { LeaderboardEntry } from '../engine/RoastTypes';
import { roastPalette } from '../palette';

function Row({ entry, index }: { entry: LeaderboardEntry; index: number }) {
  const shift = useSharedValue(28);

  useEffect(() => {
    shift.value = withDelay(index * 70, withSpring(0, { damping: 14, stiffness: 140 }));
  }, [index, shift]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: shift.value }],
    opacity: shift.value === 0 ? 1 : 0.4
  }));

  return (
    <Animated.View style={[styles.row, entry.rank === 1 && styles.lead, style]}>
      <Text style={styles.rank}>{entry.rank}</Text>
      <View style={styles.meta}>
        <Text style={styles.name}>{entry.name}</Text>
        <Text style={styles.wins}>{entry.winningRoasts} winning {entry.winningRoasts === 1 ? 'roast' : 'roasts'}</Text>
      </View>
      <Text style={styles.score}>{entry.score}</Text>
    </Animated.View>
  );
}

const Leaderboard: React.FC<{ entries: LeaderboardEntry[] }> = ({ entries }) => (
  <View style={styles.wrap}>
    <Text style={styles.title}>LEADERBOARD</Text>
    {entries.map((entry, index) => (
      <Row key={entry.id} entry={entry} index={index} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    marginTop: theme.spacing.md
  },
  title: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: theme.spacing.sm
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(20, 8, 31, 0.28)',
    borderRadius: 16,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.sm
  },
  lead: {
    borderWidth: 1,
    borderColor: roastPalette.gold
  },
  rank: {
    color: roastPalette.gold,
    fontWeight: '900',
    width: 28,
    textAlign: 'center'
  },
  meta: {
    flex: 1
  },
  name: {
    color: '#FFFFFF',
    fontWeight: '800'
  },
  wins: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12
  },
  score: {
    color: roastPalette.yellow,
    fontWeight: '900',
    fontSize: 20
  }
});

export default Leaderboard;
