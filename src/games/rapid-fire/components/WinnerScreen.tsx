import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { RapidFireLeaderboardEntry } from '../RapidFireTypes';
import { rapidPalette } from '../palette';
import ConfettiBurst from './ConfettiBurst';
import Leaderboard from './Leaderboard';

interface WinnerScreenProps {
  winners: RapidFireLeaderboardEntry[];
  entries: RapidFireLeaderboardEntry[];
  onAgain: () => void;
  onMenu: () => void;
}

const WinnerScreen: React.FC<WinnerScreenProps> = ({ winners, entries, onAgain, onMenu }) => {
  const drop = useSharedValue(-90);
  const glow = useSharedValue(0.4);
  const names = winners.map(winner => winner.name).join(' & ');
  const score = winners[0]?.score ?? 0;

  useEffect(() => {
    drop.value = withSpring(0, { damping: 11, stiffness: 120 });
    glow.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [drop, glow]);

  const crownStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: drop.value }],
    opacity: glow.value
  }));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ConfettiBurst mode="winner" />
      <Animated.Text style={[styles.crown, crownStyle]}>👑</Animated.Text>
      <Text style={styles.kicker}>GAME OVER!</Text>
      <Text style={styles.title}>THE RAPID-FIRE CHAMPION!</Text>
      <Text style={styles.name}>{names || 'Nobody'}</Text>
      <Text style={styles.score}>{score} points</Text>
      <View style={styles.board}>
        <Leaderboard entries={entries} highlightId={winners.length === 1 ? winners[0].id : undefined} />
      </View>
      <Pressable style={styles.again} onPress={onAgain}>
        <Text style={styles.againText}>PLAY AGAIN</Text>
      </Pressable>
      <Pressable style={styles.menu} onPress={onMenu}>
        <Text style={styles.menuText}>MAIN MENU</Text>
      </Pressable>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 24,
    alignItems: 'center'
  },
  crown: {
    fontSize: 72,
    textAlign: 'center'
  },
  kicker: {
    color: rapidPalette.gold,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 4
  },
  title: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 28,
    textAlign: 'center',
    marginTop: 6
  },
  name: {
    color: rapidPalette.yellow,
    fontSize: 36,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 8
  },
  score: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 18
  },
  board: {
    alignSelf: 'stretch'
  },
  again: {
    alignSelf: 'stretch',
    marginTop: 20,
    backgroundColor: rapidPalette.yellow,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center'
  },
  againText: {
    color: '#000000',
    fontWeight: '900',
    fontSize: 18
  },
  menu: {
    alignSelf: 'stretch',
    marginTop: 10,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)'
  },
  menuText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16
  }
});

export default WinnerScreen;
