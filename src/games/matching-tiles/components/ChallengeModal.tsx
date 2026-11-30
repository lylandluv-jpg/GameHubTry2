import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { MatchingTilesState } from '../MatchingTilesTypes';
import { matchingPalette } from '../palette';

interface ChallengeModalProps {
  state: MatchingTilesState;
  choosingAssignee: boolean;
  onDoIt: () => void;
  onStartAssign: () => void;
  onCancelAssign: () => void;
  onAssign: (playerId: string) => void;
  onAccept: () => void;
  onDone: () => void;
  onSkip: () => void;
}

const ChallengeModal: React.FC<ChallengeModalProps> = ({
  state,
  choosingAssignee,
  onDoIt,
  onStartAssign,
  onCancelAssign,
  onAssign,
  onAccept,
  onDone,
  onSkip
}) => {
  const scale = useSharedValue(0.85);
  const opacity = useSharedValue(0);
  const challenge = state.currentChallenge;
  const current = state.players[state.currentPlayerIndex];
  const assignee = state.players.find(player => player.id === state.assigneeId);

  useEffect(() => {
    scale.value = 0.85;
    opacity.value = 0;
    scale.value = withSpring(1, { damping: 14, stiffness: 170 });
    opacity.value = withTiming(1, { duration: 220 });
  }, [state.phase, state.currentChallenge?.id, opacity, scale]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }]
  }));

  if (!challenge) {
    return null;
  }

  const others = state.players.filter(player => player.id !== current.id);

  return (
    <View style={styles.overlay}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
      <Animated.View style={[styles.card, cardStyle]}>
        <Text style={styles.kicker}>MATCH FOUND!</Text>
        <Text style={styles.title}>You unlocked a challenge.</Text>

        {state.phase === 'CHALLENGE_ASSIGNED' && assignee && (
          <Text style={styles.banner}>{assignee.name} has been challenged!</Text>
        )}
        {state.phase === 'CHALLENGE_ACTIVE' && assignee && (
          <Text style={styles.banner}>
            {assignee.id === current.id
              ? `${assignee.name} accepts the challenge!`
              : `${assignee.name} has been challenged!`}
          </Text>
        )}

        <View style={styles.challengeBox}>
          <Text style={styles.difficulty}>{challenge.difficulty}</Text>
          <Text style={styles.challengeText}>{challenge.text}</Text>
        </View>

        {choosingAssignee && state.phase === 'CHALLENGE_SELECTION' ? (
          <View style={styles.stack}>
            <Text style={styles.prompt}>Who should perform this challenge?</Text>
            {others.map(player => (
              <Pressable
                key={player.id}
                style={styles.playerCard}
                onPress={() => onAssign(player.id)}
              >
                <Text style={styles.playerName}>{player.name}</Text>
              </Pressable>
            ))}
            <Pressable style={styles.ghost} onPress={onCancelAssign}>
              <Text style={styles.ghostText}>Back</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.stack}>
            {state.phase === 'CHALLENGE_SELECTION' && (
              <>
                <Pressable style={styles.primary} onPress={onDoIt}>
                  <Text style={styles.primaryText}>I'LL DO IT</Text>
                </Pressable>
                <Pressable style={styles.primary} onPress={onStartAssign}>
                  <Text style={styles.primaryText}>ASSIGN TO SOMEONE</Text>
                </Pressable>
              </>
            )}
            {state.phase === 'CHALLENGE_ASSIGNED' && (
              <Pressable style={styles.primary} onPress={onAccept}>
                <Text style={styles.primaryText}>ACCEPT</Text>
              </Pressable>
            )}
            {state.phase === 'CHALLENGE_ACTIVE' && (
              <Pressable style={styles.primary} onPress={onDone}>
                <Text style={styles.primaryText}>DONE</Text>
              </Pressable>
            )}
            <Pressable style={styles.ghost} onPress={onSkip}>
              <Text style={styles.ghostText}>SKIP</Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.note}>
          Everyone can decline. Skipping has no penalty.
        </Text>
      </Animated.View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 4, 18, 0.78)',
    zIndex: 20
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
    padding: 22
  },
  kicker: {
    color: matchingPalette.gold,
    fontWeight: '800',
    letterSpacing: 1.4,
    textAlign: 'center'
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 14
  },
  banner: {
    color: matchingPalette.yellow,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
    fontSize: 16
  },
  challengeBox: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16
  },
  difficulty: {
    color: matchingPalette.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8
  },
  challengeText: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '600'
  },
  stack: {
    gap: 10
  },
  prompt: {
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4
  },
  primary: {
    backgroundColor: matchingPalette.yellow,
    borderRadius: 999,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  primaryText: {
    color: matchingPalette.ink,
    fontWeight: '800',
    fontSize: 16
  },
  playerCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: matchingPalette.gold,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(85, 16, 128, 0.65)'
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center'
  },
  ghost: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  ghostText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 1
  },
  note: {
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
    marginTop: 8,
    fontSize: 13
  }
});

export default ChallengeModal;
