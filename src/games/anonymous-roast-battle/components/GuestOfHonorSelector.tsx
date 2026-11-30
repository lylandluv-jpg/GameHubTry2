import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../../../systems/ThemeSystem';
import { PublicPlayer } from '../engine/RoastTypes';
import { roastPalette } from '../palette';

interface GuestOfHonorSelectorProps {
  players: PublicPlayer[];
  guestId: string;
  guestCanSubmit: boolean;
  guestCanVote: boolean;
  onSelect: (playerId: string) => void;
  onRandom: () => void;
}

const GuestOfHonorSelector: React.FC<GuestOfHonorSelectorProps> = ({
  players,
  guestId,
  guestCanSubmit,
  guestCanVote,
  onSelect,
  onRandom
}) => (
  <View style={styles.wrap}>
    {players.map(player => {
      const selected = player.id === guestId;
      return (
        <Pressable
          key={player.id}
          style={[styles.player, selected && styles.playerOn]}
          onPress={() => onSelect(player.id)}
        >
          <Text style={[styles.playerText, selected && styles.playerTextOn]}>{player.name}</Text>
        </Pressable>
      );
    })}
    <Pressable style={styles.random} onPress={onRandom}>
      <Text style={styles.randomText}>Pick randomly</Text>
    </Pressable>
    <Text style={styles.note}>
      {guestCanSubmit
        ? 'The guest of honor writes a roast too.'
        : 'The guest of honor does not write a roast this round.'}
    </Text>
    <Text style={styles.note}>
      {guestCanVote
        ? 'The guest of honor can vote.'
        : 'The guest of honor does not vote this round.'}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    gap: theme.spacing.sm
  },
  player: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 8, 31, 0.25)'
  },
  playerOn: {
    backgroundColor: roastPalette.yellow,
    borderColor: roastPalette.yellow
  },
  playerText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18
  },
  playerTextOn: {
    color: roastPalette.ink
  },
  random: {
    minHeight: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: roastPalette.gold
  },
  randomText: {
    color: roastPalette.gold,
    fontWeight: '800'
  },
  note: {
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center'
  }
});

export default GuestOfHonorSelector;
