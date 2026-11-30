import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring
} from 'react-native-reanimated';
import { springConfig } from '../../../systems/AnimationPresets';
import { theme } from '../../../systems/ThemeSystem';
import { RevealSnapshot } from '../engine/CouplesMatchTypes';
import { couplesPalette } from '../palette';
import CompatibilityMeter from './CompatibilityMeter';
import ConfettiBurst from './ConfettiBurst';

interface FinalResultProps {
  snapshot: RevealSnapshot;
  onReview: () => void;
  onReplay: () => void;
  onMenu: () => void;
}

const FinalResult: React.FC<FinalResultProps> = ({
  snapshot,
  onReview,
  onReplay,
  onMenu
}) => {
  const card = useSharedValue(30);
  const { statistics, compatibility } = snapshot;

  useEffect(() => {
    card.value = withDelay(200, withSpring(0, springConfig));
  }, [card]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: card.value }]
  }));

  const celebrate = compatibility.percentage !== null && compatibility.percentage >= 80;

  return (
    <View>
      {celebrate ? <ConfettiBurst gold={compatibility.percentage === 100} count={18} /> : null}
      <Text style={styles.kicker}>YOUR LOVE COMPATIBILITY</Text>
      <CompatibilityMeter
        percentage={compatibility.percentage}
        crowned={compatibility.percentage === 100}
      />
      <Text style={styles.title}>{compatibility.title ?? 'NOT ENOUGH ANSWERS'}</Text>
      <Text style={styles.message}>{compatibility.message}</Text>
      {snapshot.showDetailedResults ? (
        <Animated.View style={[styles.scorecard, cardStyle]}>
          <Text style={styles.scoreTitle}>{snapshot.leaderboard[0]?.name}</Text>
          <Row label="Total questions" value={String(statistics.totalQuestions)} />
          <Row label="Correct matches" value={String(statistics.matches)} />
          <Row label="Wrong matches" value={String(statistics.mismatches)} />
          <Row label="Skipped questions" value={String(statistics.skipped)} />
          <Row
            label="Compatibility"
            value={statistics.percentage === null ? '—' : `${statistics.percentage}%`}
          />
        </Animated.View>
      ) : null}
      <View style={styles.actions}>
        {snapshot.showDetailedResults ? (
          <Pressable style={styles.secondary} onPress={onReview}>
            <Text style={styles.secondaryText}>REVIEW ANSWERS</Text>
          </Pressable>
        ) : null}
        <Pressable style={styles.primary} onPress={onReplay}>
          <Text style={styles.primaryText}>PLAY AGAIN</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={onMenu}>
          <Text style={styles.secondaryText}>MAIN MENU</Text>
        </Pressable>
      </View>
    </View>
  );
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: {
    color: couplesPalette.yellow,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center'
  },
  title: {
    color: couplesPalette.white,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: theme.spacing.md
  },
  message: {
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 24,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.lg
  },
  scorecard: {
    backgroundColor: couplesPalette.card,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 2,
    borderColor: couplesPalette.white,
    padding: theme.spacing.lg
  },
  scoreTitle: {
    color: couplesPalette.gold,
    fontWeight: '900',
    fontSize: 18,
    marginBottom: theme.spacing.md,
    textAlign: 'center'
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm
  },
  rowLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 16
  },
  rowValue: {
    color: couplesPalette.white,
    fontWeight: '800',
    fontSize: 16
  },
  actions: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg
  },
  primary: {
    backgroundColor: couplesPalette.yellow,
    borderRadius: 999,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryText: {
    color: couplesPalette.ink,
    fontWeight: '900',
    fontSize: 18
  },
  secondary: {
    borderRadius: 999,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: couplesPalette.white
  },
  secondaryText: {
    color: couplesPalette.white,
    fontWeight: '800'
  }
});

export default FinalResult;
