import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { theme } from '../../../systems/ThemeSystem';
import { GuestHistoryEntry, LeaderboardEntry } from '../engine/RoastTypes';
import { roastPalette } from '../palette';
import ConfettiBurst from './ConfettiBurst';
import Leaderboard from './Leaderboard';

function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    let frame = 0;
    const steps = 18;
    const timer = setInterval(() => {
      frame += 1;
      setShown(Math.round((value * frame) / steps));
      if (frame >= steps) {
        clearInterval(timer);
      }
    }, 40);
    return () => clearInterval(timer);
  }, [value]);

  return <Text style={styles.score}>{shown}</Text>;
}

function Crown() {
  const drop = useSharedValue(-140);
  const glow = useSharedValue(0.35);

  useEffect(() => {
    drop.value = withSpring(0, { damping: 11, stiffness: 120 });
    glow.value = withRepeat(withTiming(1, { duration: 800 }), -1, true);
  }, [drop, glow]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: drop.value }],
    shadowOpacity: glow.value
  }));

  return (
    <Animated.View style={[styles.crown, style]}>
      <Svg width={84} height={84} viewBox="0 0 64 64">
        <Path d="M8 48 L14 24 L24 34 L32 12 L40 34 L50 24 L56 48 Z" fill={roastPalette.gold} />
        <Circle cx="14" cy="22" r="3" fill={roastPalette.yellow} />
        <Circle cx="32" cy="12" r="3" fill={roastPalette.yellow} />
        <Circle cx="50" cy="22" r="3" fill={roastPalette.yellow} />
      </Svg>
    </Animated.View>
  );
}

interface WinnerScreenProps {
  winners: LeaderboardEntry[];
  leaderboard: LeaderboardEntry[];
  guestHistory: GuestHistoryEntry[];
  onAgain: () => void;
  onMenu: () => void;
}

const WinnerScreen: React.FC<WinnerScreenProps> = ({
  winners,
  leaderboard,
  guestHistory,
  onAgain,
  onMenu
}) => {
  const names = winners.map(winner => winner.name).join(' & ');
  const topScore = winners[0]?.score ?? 0;

  return (
    <View style={styles.fill}>
      <ConfettiBurst />
      <ScrollView contentContainerStyle={styles.content}>
        <Crown />
        <Text style={styles.title}>THE ULTIMATE ROAST MASTER!</Text>
        <Text style={styles.names}>{names}</Text>
        <CountUp value={topScore} />
        <Text style={styles.caption}>
          {winners.length > 1
            ? 'Joint winners share the top score'
            : `${winners[0]?.winningRoasts ?? 0} winning ${winners[0]?.winningRoasts === 1 ? 'roast' : 'roasts'}`}
        </Text>
        <Leaderboard entries={leaderboard} />
        <Text style={styles.historyTitle}>GUESTS OF HONOR</Text>
        {guestHistory.map(entry => (
          <Text key={`${entry.round}-${entry.name}`} style={styles.history}>
            Round {entry.round}: {entry.name}
          </Text>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <Pressable style={styles.primary} onPress={onAgain}>
          <Text style={styles.primaryText}>PLAY AGAIN</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={onMenu}>
          <Text style={styles.secondaryText}>MAIN MENU</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl
  },
  crown: {
    alignSelf: 'center',
    shadowColor: roastPalette.gold,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 }
  },
  title: {
    color: roastPalette.gold,
    fontWeight: '900',
    fontSize: 28,
    textAlign: 'center',
    marginTop: theme.spacing.sm
  },
  names: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: theme.spacing.sm
  },
  score: {
    color: roastPalette.yellow,
    fontSize: 48,
    fontWeight: '900',
    textAlign: 'center'
  },
  caption: {
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center'
  },
  historyTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm
  },
  history: {
    color: 'rgba(255,255,255,0.85)',
    marginBottom: 4
  },
  footer: {
    padding: theme.spacing.lg,
    gap: theme.spacing.sm
  },
  primary: {
    backgroundColor: roastPalette.yellow,
    borderRadius: 999,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryText: {
    color: roastPalette.ink,
    fontWeight: '900'
  },
  secondary: {
    borderRadius: 999,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF'
  },
  secondaryText: {
    color: '#FFFFFF',
    fontWeight: '800'
  }
});

export default WinnerScreen;
