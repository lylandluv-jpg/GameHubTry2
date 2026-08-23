/**
 * Multiplayer Mainstream or Adult Film – Example game using the reusable Multiplayer API.
 * Games do NOT use socket directly; they use Multiplayer.createRoom, joinRoom, startGame, sendAction, onStateUpdate, onRoomUpdate.
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Multiplayer } from '../src/multiplayer';
import type { MultiplayerPlayer } from '../src/multiplayer';
import { theme } from '../src/systems/ThemeSystem';

type Screen = 'lobby' | 'room' | 'game';

export default function MultiplayerMainstreamOrAdultFilmScreen() {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>('lobby');
  const [playerName, setPlayerName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [players, setPlayers] = useState<MultiplayerPlayer[]>([]);
  const [gameState, setGameState] = useState<Record<string, unknown> | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const roomState = Multiplayer.getRoomState();

  useEffect(() => {
    const unsubState = Multiplayer.onStateUpdate((state) => {
      setGameState(state);
    });
    const unsubRoom = Multiplayer.onRoomUpdate((payload) => {
      setPlayers(payload.players ?? []);
    });
    return () => {
      unsubState();
      unsubRoom();
    };
  }, []);

  useEffect(() => {
    if (roomState.roomCode && roomState.players.length > 0) {
      setPlayers(roomState.players);
      setScreen(roomState.gameStarted ? 'game' : 'room');
      if (roomState.gameState) setGameState(roomState.gameState);
    }
  }, [roomState.roomCode, roomState.players.length, roomState.gameStarted, roomState.gameState]);

  const handleCreateRoom = useCallback(async () => {
    const name = playerName.trim() || 'Host';
    setError(null);
    setLoading(true);
    try {
      await Multiplayer.createRoom('mainstream-or-adult-film', name);
      setScreen('room');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create room');
    } finally {
      setLoading(false);
    }
  }, [playerName]);

  const handleJoinRoom = useCallback(async () => {
    const name = playerName.trim() || 'Player';
    const code = roomCodeInput.trim().toUpperCase();
    if (!code) {
      setError('Enter room code');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await Multiplayer.joinRoom(code, name);
      setScreen('room');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to join room');
    } finally {
      setLoading(false);
    }
  }, [playerName, roomCodeInput]);

  const handleLeaveRoom = useCallback(() => {
    Multiplayer.leaveRoom();
    setScreen('lobby');
    setGameState(null);
    setPlayers([]);
  }, []);

  const handleStartGame = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      await Multiplayer.startGame();
      setGameState(Multiplayer.getRoomState().gameState);
      setScreen('game');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start game');
    } finally {
      setLoading(false);
    }
  }, []);

  const sendAction = useCallback(async (action: Record<string, unknown>) => {
    setActionError(null);
    try {
      await Multiplayer.sendAction({ type: action.type as string, ...action });
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Action failed');
    }
  }, []);

  if (screen === 'lobby') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Mainstream or Adult Film (Online)</Text>
        <Text style={styles.subtitle}>Create or join a room</Text>
        <TextInput
          style={styles.input}
          placeholder="Your name"
          placeholderTextColor="#888"
          value={playerName}
          onChangeText={setPlayerName}
          autoCapitalize="words"
        />
        <Pressable style={styles.primaryButton} onPress={handleCreateRoom} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Create room</Text>}
        </Pressable>
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or join with code</Text>
          <View style={styles.dividerLine} />
        </View>
        <TextInput
          style={styles.input}
          placeholder="Room code (e.g. ABC12)"
          placeholderTextColor="#888"
          value={roomCodeInput}
          onChangeText={(t) => setRoomCodeInput(t.toUpperCase().slice(0, 5))}
          autoCapitalize="characters"
          maxLength={5}
        />
        <Pressable style={styles.secondaryButton} onPress={handleJoinRoom} disabled={loading}>
          <Text style={styles.secondaryButtonText}>Join room</Text>
        </Pressable>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>
      </View>
    );
  }

  if (screen === 'room') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Room {roomState.roomCode}</Text>
        <Text style={styles.roomCode}>{roomState.roomCode}</Text>
        <Text style={styles.label}>Players ({players.length})</Text>
        <ScrollView style={styles.playerList}>
          {players.map((p) => (
            <View key={p.id} style={styles.playerRow}>
              <Text style={styles.playerName}>{p.name}</Text>
              {p.id === roomState.hostId ? <Text style={styles.hostBadge}>Host</Text> : null}
              {!p.connected ? <Text style={styles.offlineBadge}>Offline</Text> : null}
            </View>
          ))}
        </ScrollView>
        {Multiplayer.isHost() && (
          <Pressable style={styles.primaryButton} onPress={handleStartGame} disabled={loading || players.length < 1}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Start game</Text>}
          </Pressable>
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.leaveButton} onPress={handleLeaveRoom}>
          <Text style={styles.leaveButtonText}>Leave room</Text>
        </Pressable>
      </View>
    );
  }

  // Game screen – driven by server gameState
  const phase = (gameState?.phase as string) || 'show_film';
  const currentFilm = gameState?.currentFilm as { title: string; isAdult: boolean; answer: string } | undefined;
  const playerResponses = (gameState?.playerResponses as Record<string, boolean>) ?? {};
  const isHost = Multiplayer.isHost();
  const hasResponded = playerResponses[roomState.playerId ?? ''] !== undefined;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mainstream or Adult Film</Text>
      {actionError ? <Text style={styles.error}>{actionError}</Text> : null}

      {phase === 'show_film' && (
        <View style={styles.gameSection}>
          <Text style={styles.filmLabel}>GENRE CHECK</Text>
          <View style={styles.filmCard}>
            <Text style={styles.filmText}>"{currentFilm?.title}"</Text>
          </View>
          {!hasResponded && (
            <View style={styles.responseRow}>
              <Pressable
                style={[styles.responseButton, styles.adultButton]}
                onPress={() => sendAction({ type: 'respond', isAdult: true })}
              >
                <Text style={styles.responseButtonText}>🔞 ADULT FILM</Text>
              </Pressable>
              <Pressable
                style={[styles.responseButton, styles.realButton]}
                onPress={() => sendAction({ type: 'respond', isAdult: false })}
              >
                <Text style={styles.responseButtonText}>🎬 REAL MOVIE</Text>
              </Pressable>
            </View>
          )}
          {hasResponded && (
            <Text style={styles.waitingText}>Waiting for other players...</Text>
          )}
        </View>
      )}

      {phase === 'show_result' && (
        <View style={styles.gameSection}>
          <Text style={styles.resultLabel}>Answer Revealed</Text>
          <View style={styles.filmCard}>
            <Text style={styles.filmText}>"{currentFilm?.title}"</Text>
          </View>
          <View style={styles.answerCard}>
            <Text style={styles.answerText}>{currentFilm?.answer}</Text>
          </View>
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsTitle}>Player Answers:</Text>
            {players.map((p) => {
              const isAdultChoice = playerResponses[p.id];
              return (
                <View key={p.id} style={styles.resultRow}>
                  <Text style={styles.resultPlayerName}>{p.name}</Text>
                  <Text style={[
                    styles.resultBadge,
                    isAdultChoice ? styles.resultBadgeAdult : styles.resultBadgeReal
                  ]}>
                    {isAdultChoice ? '🔞 Adult' : '🎬 Real'}
                  </Text>
                </View>
              );
            })}
          </View>
          {isHost && (
            <Pressable
              style={styles.primaryButton}
              onPress={() => sendAction({ type: 'next_film' })}
            >
              <Text style={styles.primaryButtonText}>Next Film</Text>
            </Pressable>
          )}
          {!isHost && (
            <Text style={styles.waitingText}>Waiting for host to continue...</Text>
          )}
        </View>
      )}

      {phase === 'game_over' && (
        <View style={styles.gameSection}>
          <Text style={styles.resultsLabel}>Game Over!</Text>
          <View style={styles.resultsContainer}>
            <Text style={styles.finalTitle}>Thanks for playing!</Text>
            {isHost && (
              <Pressable
                style={styles.primaryButton}
                onPress={() => {
                  setScreen('room');
                  sendAction({ type: 'reset_game' });
                }}
              >
                <Text style={styles.primaryButtonText}>Back to Room</Text>
              </Pressable>
            )}
            {!isHost && (
              <Text style={styles.waitingText}>Waiting for host...</Text>
            )}
          </View>
        </View>
      )}

      <Pressable style={styles.leaveButton} onPress={() => Alert.alert('Leave game?', 'Exit multiplayer?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: () => { handleLeaveRoom(); router.back(); } },
      ])}>
        <Text style={styles.leaveButtonText}>Leave game</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0F',
    padding: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 24,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#fff',
    marginBottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  primaryButton: {
    backgroundColor: '#FF4444',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#FF4444',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  secondaryButtonText: {
    color: '#FF4444',
    fontSize: 16,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  dividerText: {
    marginHorizontal: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
  },
  roomCode: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 8,
    color: '#FF4444',
    marginBottom: 24,
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 8,
  },
  playerList: {
    maxHeight: 200,
    marginBottom: 24,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  playerName: {
    fontSize: 16,
    color: '#fff',
    flex: 1,
  },
  hostBadge: {
    fontSize: 12,
    color: '#FF4444',
    fontWeight: '600',
  },
  offlineBadge: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.4)',
    marginLeft: 8,
  },
  leaveButton: {
    marginTop: 'auto',
    padding: 16,
    alignItems: 'center',
  },
  leaveButtonText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
  },
  backButton: {
    marginTop: 24,
    padding: 12,
  },
  backButtonText: {
    color: '#FF4444',
    fontSize: 14,
  },
  error: {
    color: '#c0392b',
    fontSize: 14,
    marginBottom: 12,
  },
  gameSection: {
    marginBottom: 24,
  },
  filmLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  filmCard: {
    padding: 24,
    backgroundColor: '#16161F',
    borderRadius: 16,
    marginBottom: 16,
  },
  filmText: {
    fontSize: 36,
    color: '#fff',
    textAlign: 'center',
    lineHeight: 44,
    fontWeight: '900',
  },
  responseRow: {
    flexDirection: 'row',
    gap: 16,
  },
  responseButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  adultButton: {
    backgroundColor: '#FF4444',
  },
  realButton: {
    backgroundColor: '#2ECC71',
  },
  responseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  waitingText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  resultLabel: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  answerCard: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    marginBottom: 16,
  },
  answerText: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    lineHeight: 24,
  },
  resultsContainer: {
    marginTop: 16,
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#16161F',
    borderRadius: 8,
    marginBottom: 8,
  },
  resultPlayerName: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
  },
  resultBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
  },
  resultBadgeAdult: {
    backgroundColor: '#FF4444',
    color: '#fff',
  },
  resultBadgeReal: {
    backgroundColor: '#2ECC71',
    color: '#fff',
  },
  finalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 24,
  },
});