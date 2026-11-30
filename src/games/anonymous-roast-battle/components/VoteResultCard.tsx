import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../../../systems/ThemeSystem';
import { RevealedRoast } from '../engine/RoastTypes';
import { roastPalette } from '../palette';

interface VoteResultCardProps {
  entry: RevealedRoast;
  showAuthor: boolean;
}

const VoteResultCard: React.FC<VoteResultCardProps> = ({ entry, showAuthor }) => {
  const [shownVotes, setShownVotes] = useState(0);

  useEffect(() => {
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      setShownVotes(Math.min(entry.votes, step));
      if (step >= entry.votes) {
        clearInterval(timer);
      }
    }, 90);
    return () => clearInterval(timer);
  }, [entry.votes, entry.anonymousId]);

  return (
    <View style={[styles.card, entry.isWinner && styles.winner]}>
      <Text style={styles.kicker}>
        {entry.isSkipped ? 'SKIPPED' : `ROAST #${entry.displayOrder}`}
        {entry.isWinner ? '  ·  WINNING ROAST' : ''}
      </Text>
      <Text style={styles.copy}>
        {entry.isSkipped ? 'No roast submitted.' : entry.content}
      </Text>
      <Text style={styles.votes}>{shownVotes} {shownVotes === 1 ? 'vote' : 'votes'}</Text>
      <Text style={styles.points}>{entry.points} pts</Text>
      {showAuthor && entry.authorName ? (
        <Text style={styles.author}>AUTHOR: {entry.authorName}</Text>
      ) : (
        <Text style={styles.author}>Author hidden by the house rules</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: roastPalette.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm
  },
  winner: {
    borderColor: roastPalette.gold,
    borderWidth: 2,
    shadowColor: roastPalette.gold,
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 6
  },
  kicker: {
    color: roastPalette.gold,
    fontWeight: '900',
    marginBottom: theme.spacing.sm
  },
  copy: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 22
  },
  votes: {
    color: '#FFFFFF',
    fontWeight: '800',
    marginTop: theme.spacing.sm
  },
  points: {
    color: roastPalette.green,
    fontWeight: '800'
  },
  author: {
    color: roastPalette.yellow,
    fontWeight: '900',
    marginTop: theme.spacing.sm
  }
});

export default VoteResultCard;
