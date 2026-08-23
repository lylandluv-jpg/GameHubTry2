/**
 * Multiplayer Info vs InfoX – Example game using the reusable Multiplayer API.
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

const CATEGORIES = [
  { id: 'science', name: 'Science' },
  { id: 'history', name: 'History' },
  { id: 'geography', name: 'Geography' },
  { id: 'pop-culture', name: 'Pop Culture' },
  { id: 'technology', name: 'Technology' },
];

export default function MultiplayerInfoVsInfoxScreen() {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>('lobby');
  const [playerName, setPlayerName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('science');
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
      await Multiplayer.createRoom('info-vs-infox', name);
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
      await Multiplayer.sendAction({ type: 'select_category', categoryId: selectedCategory });
      await Multiplayer.startGame();
      setGameState(Multiplayer.getRoomState().gameState);
      setScreen('game');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start game');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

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
        <Text style={styles.title}>Info vs InfoX (Online)</Text>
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
          <View style={styles.packSelectionContainer}>
            <Text style={styles.label}>Select Category</Text>
            <View style={styles.packGrid}>
              {CATEGORIES.map((category) => (
                <Pressable
                  key={category.id}
                  style={[
                    styles.packButton,
                    selectedCategory === category.id && styles.packButtonActive
                  ]}
                  onPress={() => setSelectedCategory(category.id)}
                >
                  <Text style={[
                    styles.packButtonText,
                    selectedCategory === category.id && styles.packButtonTextActive
                  ]}>
                    {category.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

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
  const phase = (gameState?.phase as string) || 'show_claim';
  const currentClaim = gameState?.currentClaim as { text: string; answer: string; explanation: string } | undefined;
  const playerResponses = (gameState?.playerResponses as Record<string, string>) ?? {};
  const isHost = Multiplayer.isHost();
  const hasResponded = playerResponses[roomState.playerId ?? ''] !== undefined;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>INFO VS INFOX</Text>
      {actionError ? <Text style={styles.error}>{actionError}</Text> : null}

      {phase === 'show_claim' && (
        <View style={styles.gameSection}>
          <Text style={styles.claimLabel}>CLAIM 1/10</Text>
          <View style={styles.claimCard}>
            <Text style={styles.claimText}>{currentClaim?.text}</Text>
          </View>
          {!hasResponded && (
            <View style={styles.responseRow}>
              <Pressable
                style={[styles.responseButton, styles.infoButton]}
                onPress={() => sendAction({ type: 'respond', choice: 'INFO' })}
              >
                <Text style={styles.emoji}>✅</Text>
                <Text style={styles.responseButtonText}>INFO</Text>
              </Pressable>
              <Pressable
                style={[styles.responseButton, styles.infoxButton]}
                onPress={() => sendAction({ type: 'respond', choice: 'INFOX' })}
              >
                <Text style={styles.emoji}>❌</Text>
                <Text style={styles.responseButtonText}>INFOX</Text>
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
          <Text style={styles.resultLabel}>Verification Complete</Text>
          <View style={styles.claimCard}>
            <Text style={styles.claimText}>{currentClaim?.text}</Text>
          </View>
          <View style={styles.answerCard}>
            <Text style={styles.resultText}>
              {currentClaim?.answer === 'INFO' ? '✅ CORRECT' : '❌ WRONG'}
            </Text>
            <Text style={styles.explanationText}>{currentClaim?.explanation}</Text>
          </View>
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsTitle}>Player Answers:</Text>
            {players.map((p) => {
              const choice = playerResponses[p.id];
              return (
                <View key={p.id} style={styles.resultRow}>
                  <Text style={styles.resultPlayerName}>{p.name}</Text>
                  <Text style={[
                    styles.resultBadge,
                    choice === 'INFO' ? styles.resultBadgeInfo : styles.resultBadgeInfox
                  ]}>
                    {choice === 'INFO' ? '✅ Info' : '❌ InfoX'}
                  </Text>
                </View>
              );
            })}
          </View>
          {isHost && (
            <Pressable
              style={styles.nextButton}
              onPress={() => sendAction({ type: 'next_claim' })}
            >
              <Text style={styles.nextButtonText}>Next</Text>
              <Text style={styles.arrowEmoji}>➡️</Text>
            </Pressable>
          )}
          {!isHost && (
            <Text style={styles.waitingText}>Waiting for host to continue...</Text>
          )}
        </View>
      )}

      {phase === 'game_over' && (
        <View style={styles.gameSection}>
          <Text style={styles.resultsLabel}>Verification Complete</Text>
          <View style={styles.resultsContainer}>
            <Text style={styles.finalTitle}>Great fact-checking!</Text>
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
    backgroundColor: '#0d0d0d',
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
    backgroundColor: '#0984e3',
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
    borderColor: '#0984e3',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  secondaryButtonText: {
    color: '#0984e3',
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
    color: '#0984e3',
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
    color: '#0984e3',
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
    color: '#0984e3',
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
  packSelectionContainer: {
    marginBottom: 24,
  },
  packGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  packButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  packButtonActive: {
    backgroundColor: '#0984e3',
    borderColor: '#0984e3',
  },
  packButtonText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
  },
  packButtonTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  claimLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: 'rgba(255, 255, 255, 0.3)',
    marginBottom: 24,
  },
  claimCard: {
    backgroundColor: '#1f1f1f',
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  claimText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 32,
  },
  responseRow: {
    flexDirection: 'row',
    gap: 16,
  },
  responseButton: {
    flex: 1,
    paddingVertical: 24,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoButton: {
    backgroundColor: '#0984e3',
  },
  infoxButton: {
    backgroundColor: '#6c5ce7',
  },
  emoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  responseButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
  },
  waitingText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  resultLabel: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  answerCard: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 24,
    marginBottom: 16,
    borderWidth: 3,
    borderColor: '#0984e3',
  },
  resultText: {
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 12,
    textAlign: 'center',
    color: '#0984e3',
  },
  explanationText: {
    color: '#333',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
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
    backgroundColor: '#1f1f1f',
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
  resultBadgeInfo: {
    backgroundColor: '#0984e3',
    color: '#fff',
  },
  resultBadgeInfox: {
    backgroundColor: '#6c5ce7',
    color: '#fff',
  },
  nextButton: {
    backgroundColor: '#0984e3',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
  },
  arrowEmoji: {
    fontSize: 18,
  },
  finalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 24,
  },
});