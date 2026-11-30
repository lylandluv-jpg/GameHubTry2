import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { MatchingTilesState } from '../MatchingTilesTypes';
import TileCard from './Tile';

interface TileGridProps {
  state: MatchingTilesState;
  onPressTile: (tileId: string) => void;
}

function feedbackFor(state: MatchingTilesState, tileId: string): 'none' | 'selected' | 'match' | 'mismatch' {
  const isFirst = state.firstTileId === tileId;
  const isSecond = state.secondTileId === tileId;
  if (!isFirst && !isSecond) {
    return 'none';
  }
  if (state.phase === 'CHALLENGE_SELECTION' || state.phase === 'CHALLENGE_ASSIGNED' || state.phase === 'CHALLENGE_ACTIVE' || state.phase === 'GAME_OVER') {
    return 'match';
  }
  if (state.phase === 'CHECKING_MATCH') {
    return 'mismatch';
  }
  return 'selected';
}

const TileGrid: React.FC<TileGridProps> = ({ state, onPressTile }) => {
  const { width } = useWindowDimensions();
  const columns = 4;
  const gap = 10;
  const pad = 16;
  const size = Math.max(64, Math.floor((width - pad * 2 - gap * (columns - 1)) / columns));
  const interactive = state.phase === 'PLAYING';

  return (
    <View style={[styles.grid, { gap }]}>
      {state.tiles.map(tile => {
        const faceUp = tile.matched || tile.id === state.firstTileId || tile.id === state.secondTileId;
        return (
          <TileCard
            key={tile.id}
            tile={tile}
            size={size}
            faceUp={faceUp}
            feedback={feedbackFor(state, tile.id)}
            disabled={!interactive || tile.matched || tile.id === state.firstTileId}
            onPress={onPressTile}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center'
  }
});

export default TileGrid;
