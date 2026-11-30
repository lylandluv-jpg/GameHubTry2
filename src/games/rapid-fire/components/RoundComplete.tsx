import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RapidFireLeaderboardEntry, RapidFireResult } from '../RapidFireTypes';
import { rapidPalette } from '../palette';
import ConfettiBurst from './ConfettiBurst';
import Leaderboard from './Leaderboard';

interface RoundCompleteProps {
  playerName: string;
  result: RapidFireResult;
  pointsAwarded: number;
  entries: RapidFireLeaderboardEntry[];
  highlightId: string;
  pendingElimination: boolean;
  onEliminate: () => void;
  onSpare: () => void;
  onNext: () => void;
}

function headline(result: RapidFireResult): { title: string; detail: string } {
  if (result === 'SUCCESS') {
    return { title: 'IMPRESSIVE!', detail: 'Challenge completed!' };
  }
  if (result === 'SKIPPED') {
    return { title: 'SKIPPED', detail: 'No points. The phone moves on.' };
  }
  return { title: "TIME'S UP!", detail: 'Too slow!' };
}

const RoundComplete: React.FC<RoundCompleteProps> = ({
  playerName,
  result,
  pointsAwarded,
  entries,
  highlightId,
  pendingElimination,
  onEliminate,
  onSpare,
  onNext
}) => {
  const copy = headline(result);
  return (
    <View style={styles.fill}>
      {result === 'SUCCESS' ? <ConfettiBurst /> : null}
      <Text style={styles.kicker}>ROUND COMPLETE!</Text>
      <Text style={[styles.title, result === 'SUCCESS' ? styles.good : styles.bad]}>{copy.title}</Text>
      <Text style={styles.detail}>{copy.detail}</Text>
      <Text style={styles.points}>
        {playerName} · +{pointsAwarded}
      </Text>
      <Leaderboard entries={entries} highlightId={highlightId} />
      {pendingElimination ? (
        <View style={styles.vote}>
          <Text style={styles.voteTitle}>{playerName} missed three in a row.</Text>
          <Text style={styles.voteBody}>The group can eliminate them or let them stay.</Text>
          <View style={styles.voteRow}>
            <Pressable style={styles.spare} onPress={onSpare}>
              <Text style={styles.spareText}>SPARE</Text>
            </Pressable>
            <Pressable style={styles.eliminate} onPress={onEliminate}>
              <Text style={styles.eliminateText}>ELIMINATE</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable style={styles.next} onPress={onNext}>
          <Text style={styles.nextText}>NEXT PLAYER</Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    padding: 24,
    justifyContent: 'center'
  },
  kicker: {
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '800',
    letterSpacing: 1.5,
    textAlign: 'center'
  },
  title: {
    fontSize: 40,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 6
  },
  good: {
    color: rapidPalette.green
  },
  bad: {
    color: rapidPalette.red
  },
  detail: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 18,
    marginBottom: 8
  },
  points: {
    color: rapidPalette.yellow,
    textAlign: 'center',
    fontWeight: '900',
    fontSize: 22,
    marginBottom: 16
  },
  next: {
    marginTop: 18,
    backgroundColor: rapidPalette.yellow,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center'
  },
  nextText: {
    color: '#000000',
    fontWeight: '900',
    fontSize: 18
  },
  vote: {
    marginTop: 16
  },
  voteTitle: {
    color: rapidPalette.yellow,
    fontWeight: '900',
    textAlign: 'center',
    fontSize: 18
  },
  voteBody: {
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12
  },
  voteRow: {
    flexDirection: 'row',
    gap: 10
  },
  spare: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF'
  },
  spareText: {
    color: '#FFFFFF',
    fontWeight: '900'
  },
  eliminate: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: rapidPalette.red
  },
  eliminateText: {
    color: '#FFFFFF',
    fontWeight: '900'
  }
});

export default RoundComplete;
