import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RapidFireLeaderboardEntry } from '../RapidFireTypes';
import { rapidPalette } from '../palette';

interface LeaderboardProps {
  entries: RapidFireLeaderboardEntry[];
  highlightId?: string;
}

const Leaderboard: React.FC<LeaderboardProps> = ({ entries, highlightId }) => (
  <View style={styles.wrap}>
    {entries.map(entry => {
      const active = entry.id === highlightId;
      return (
        <View key={entry.id} style={[styles.row, active && styles.active]}>
          <Text style={styles.rank}>{entry.rank}</Text>
          <Text style={styles.name}>
            {entry.name}
            {entry.eliminated ? ' · out' : ''}
          </Text>
          <Text style={styles.score}>{entry.score}</Text>
        </View>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    gap: 8
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  active: {
    backgroundColor: 'rgba(253,253,78,0.16)',
    borderWidth: 1,
    borderColor: rapidPalette.yellow
  },
  rank: {
    width: 28,
    color: rapidPalette.yellow,
    fontWeight: '900',
    fontSize: 16
  },
  name: {
    flex: 1,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16
  },
  score: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 18
  }
});

export default Leaderboard;
