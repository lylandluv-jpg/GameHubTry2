import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { getWinners, getLeaderboard } from '../MatchingTilesEngine';
import { MatchingTilesState } from '../MatchingTilesTypes';
import { matchingPalette } from '../palette';
import ConfettiBurst from './ConfettiBurst';

interface WinnerScreenProps {
  state: MatchingTilesState;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

const WinnerScreen: React.FC<WinnerScreenProps> = ({
  state,
  onPlayAgain,
  onMainMenu
}) => {
  const drop = useSharedValue(-180);
  const glow = useSharedValue(1);
  const winners = getWinners(state);
  const board = getLeaderboard(state);
  const tied = winners.length > 1;

  useEffect(() => {
    drop.value = withSpring(0, { damping: 9, stiffness: 120, mass: 0.7 });
    glow.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 700 }),
        withTiming(1, { duration: 700 })
      ),
      -1,
      false
    );
  }, [drop, glow]);

  const crownStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: drop.value },
      { scale: glow.value }
    ]
  }));

  return (
    <View style={styles.overlay}>
      <ConfettiBurst />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.card}>
        <Text style={styles.kicker}>GAME OVER!</Text>
        <Animated.Text style={[styles.crown, crownStyle]}>👑</Animated.Text>
        <Text style={styles.heading}>
          {tied ? 'WE HAVE WINNERS!' : 'WE HAVE A WINNER!'}
        </Text>
        <Text style={styles.names}>
          {winners.map(winner => winner.name).join('  ·  ')}
        </Text>
        <Text style={styles.pairs}>
          {winners[0]?.matches ?? 0} matching pairs
        </Text>

        <View style={styles.board}>
          {board.map(entry => (
            <View key={entry.id} style={styles.row}>
              <Text style={styles.rank}>#{entry.rank}</Text>
              <Text style={styles.player}>{entry.name}</Text>
              <Text style={styles.matches}>{entry.matches}</Text>
            </View>
          ))}
        </View>

        <Pressable style={styles.primary} onPress={onPlayAgain}>
          <Text style={styles.primaryText}>PLAY AGAIN</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={onMainMenu}>
          <Text style={styles.secondaryText}>MAIN MENU</Text>
        </Pressable>
      </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 4, 18, 0.82)',
    zIndex: 30
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20
  },
  card: {
    backgroundColor: matchingPalette.card,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: matchingPalette.gold,
    padding: 22,
    alignItems: 'center'
  },
  kicker: {
    color: matchingPalette.yellow,
    fontWeight: '900',
    letterSpacing: 1.5,
    fontSize: 14
  },
  crown: {
    fontSize: 64,
    marginVertical: 6,
    textShadowColor: matchingPalette.gold,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center'
  },
  names: {
    color: matchingPalette.gold,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8
  },
  pairs: {
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
    marginBottom: 16
  },
  board: {
    alignSelf: 'stretch',
    gap: 8,
    marginBottom: 18
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  rank: {
    color: matchingPalette.gold,
    width: 36,
    fontWeight: '800'
  },
  player: {
    color: '#FFFFFF',
    flex: 1,
    fontWeight: '700'
  },
  matches: {
    color: matchingPalette.yellow,
    fontWeight: '800'
  },
  primary: {
    alignSelf: 'stretch',
    backgroundColor: matchingPalette.yellow,
    borderRadius: 999,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  primaryText: {
    color: matchingPalette.ink,
    fontWeight: '900',
    fontSize: 16
  },
  secondary: {
    alignSelf: 'stretch',
    borderRadius: 999,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)'
  },
  secondaryText: {
    color: '#FFFFFF',
    fontWeight: '800'
  }
});

export default WinnerScreen;
