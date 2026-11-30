import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MatchingPlayer } from '../MatchingTilesTypes';
import { matchingPalette } from '../palette';

interface PlayerTurnIndicatorProps {
  players: MatchingPlayer[];
  currentPlayerId: string;
}

const PlayerTurnIndicator: React.FC<PlayerTurnIndicatorProps> = ({
  players,
  currentPlayerId
}) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {players.map(player => {
        const active = player.id === currentPlayerId;
        return (
          <View
            key={player.id}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.name, active && styles.nameActive]} numberOfLines={1}>
              {player.name}
            </Text>
            <Text style={[styles.score, active && styles.scoreActive]}>{player.matches}</Text>
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: {
    gap: 8,
    paddingVertical: 4
  },
  chip: {
    minWidth: 84,
    maxWidth: 140,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 8, 31, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  chipActive: {
    backgroundColor: matchingPalette.yellow,
    borderColor: matchingPalette.yellow
  },
  name: {
    color: '#FFFFFF',
    fontWeight: '700',
    flexShrink: 1
  },
  nameActive: {
    color: matchingPalette.ink
  },
  score: {
    color: matchingPalette.gold,
    fontWeight: '800'
  },
  scoreActive: {
    color: matchingPalette.ink
  }
});

export default PlayerTurnIndicator;
