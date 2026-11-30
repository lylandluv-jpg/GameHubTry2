import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming
} from 'react-native-reanimated';
import { rapidPalette } from '../palette';

interface PlayerHandoffProps {
  name: string;
  onReady: () => void;
  onMenu: () => void;
}

const PlayerHandoff: React.FC<PlayerHandoffProps> = ({ name, onReady, onMenu }) => {
  const scale = useSharedValue(0.92);

  useEffect(() => {
    scale.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [scale]);

  const nameStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }));

  return (
    <View style={styles.fill}>
      <Pressable style={styles.menu} onPress={onMenu}>
        <Text style={styles.menuText}>Main menu</Text>
      </Pressable>
      <Text style={styles.kicker}>PASS THE PHONE TO</Text>
      <Animated.Text style={[styles.name, nameStyle]}>{name}</Animated.Text>
      <Text style={styles.hint}>Only {name} should look at the next prompt.</Text>
      <Pressable style={styles.ready} onPress={onReady}>
        <Text style={styles.readyText}>READY!</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  menu: {
    position: 'absolute',
    top: 8,
    left: 20
  },
  menuText: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  kicker: {
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '800',
    letterSpacing: 2,
    fontSize: 16
  },
  name: {
    color: rapidPalette.yellow,
    fontSize: 52,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 16
  },
  hint: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 16,
    marginBottom: 32
  },
  ready: {
    backgroundColor: rapidPalette.yellow,
    borderRadius: 999,
    paddingVertical: 18,
    paddingHorizontal: 48,
    minWidth: 220,
    alignItems: 'center'
  },
  readyText: {
    color: '#000000',
    fontWeight: '900',
    fontSize: 22,
    letterSpacing: 1
  }
});

export default PlayerHandoff;
