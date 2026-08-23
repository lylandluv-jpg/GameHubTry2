/**
 * Multiplayer Truth or Drink – Example game using the reusable Multiplayer API.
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
import { questions } from '../src/games/truth-or-drink/content';

type Screen = 'lobby' | 'room' | 'game';

export default function MultiplayerTruthOrDrinkScreen() {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>('lobby');
  const [playerName, setPlayerName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [selectedPack, setSelectedPack] = useState<string>('original');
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
      await Multiplayer.createRoom('truth-or-drink', name);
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
      await Multiplayer.sendAction({ type: 'select_pack', packId: selectedPack });
      await Multiplayer.startGame();
      setGameState(Multiplayer.getRoomState().gameState);
      setScreen('game');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start game');
    } finally {
      setLoading(false);
    }
  }, [selectedPack]);

  const sendAction = useCallback(async (action: Record<string, unknown>) => {
    setActionError(null);
    try {
      await Multiplayer.sendAction({ type: action.type as string, ...action });
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Action failed');
    }
  }, []);

  const PACKS = [
    { id: 'original', name: 'Original' },
    { id: 'spicy', name: 'Spicy' },
    { id: 'extreme', name: 'Extreme', warning: 'Adults only' },
  ];

  if (screen === 'lobby') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Truth or Drink (Online)</Text>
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
            <Text style={styles.label}>Select Pack</Text>
            <View style={styles.packGrid}>
              {PACKS.map((pack) => (
                <Pressable
                  key={pack.id}
                  style={[
                    styles.packButton,
                    selectedPack === pack.id && styles.packButtonActive
                  ]}
                  onPress={() => setSelectedPack(pack.id)}
                >
                  <Text style={[
                    styles.packButtonText,
                    selectedPack === pack.id && styles.packButtonTextActive
                  ]}>
                    {pack.name}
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
  const phase = (gameState?.phase as string) || 'select_player';
  const currentPlayerIndex = (gameState?.currentPlayerIndex as number) ?? 0;
  const currentPlayer = players[currentPlayerIndex];
  const currentQuestion = gameState?.currentQuestion as string | undefined;
  const questionAnswered = (gameState?.questionAnswered as boolean) ?? false;
  const isCurrentPlayer = currentPlayer?.id === roomState.playerId;
  const isHost = Multiplayer.isHost();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Truth or Drink</Text>
      {actionError ? <Text style={styles.error}>{actionError}</Text> : null}

      {phase === 'select_player' && (
        <View style={styles.gameSection}>
          <Text style={styles.phaseLabel}>Who's up?</Text>
          {isHost ? (
            <View style={styles.playerGrid}>
              {players.map((p, idx) => (
                <Pressable
                  key={p.id}
                  style={[styles.playerChip, idx === currentPlayerIndex && styles.playerChipSelected]}
                  onPress={() => sendAction({ type: 'choose_player', playerIndex: idx })}
                >
                  <Text style={styles.playerChipText}>{p.name}</Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <Text style={styles.waitingText}>Waiting for host to choose...</Text>
          )}
        </View>
      )}

      {phase === 'show_question' && (
        <View style={styles.gameSection}>
          <Text style={styles.phaseLabel}>{currentPlayer?.name}'s Turn</Text>
          <View style={styles.questionCard}>
            <Text style={styles.questionText}>{currentQuestion}</Text>
          </View>
          {!questionAnswered && isCurrentPlayer && (
            <View style={styles.responseRow}>
              <Pressable
                style={[styles.responseButton, styles.answerButton]}
                onPress={() => sendAction({ type: 'answer_question' })}
              >
                <Text style={styles.responseButtonText}>Answer</Text>
              </Pressable>
              <Pressable
                style={[styles.responseButton, styles.drinkButton]}
                onPress={() => sendAction({ type: 'drink_instead' })}
              >
                <Text style={styles.responseButtonText}>Drink</Text>
              </Pressable>
            </View>
          )}
          {questionAnswered && (
            <Text style={styles.waitingText}>
              {isHost ? 'Move to next player' : 'Waiting for host...'}
            </Text>
          )}
          {isHost && questionAnswered && (
            <Pressable
              style={styles.primaryButton}
              onPress={() => sendAction({ type: 'next_player', playerCount: players.length })}
            >
              <Text style={styles.primaryButtonText}>Next Player</Text>
            </Pressable>
          )}
        </View>
      )}

      {phase === 'game_over' && (
        <View style={styles.gameSection}>
          <Text style={styles.resultsLabel}>Game Over!</Text>
          <View style={styles.resultsContainer}>
            <Text style={styles.finalTitle}>Cheers! 🍺</Text>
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
    backgroundColor: '#0F172A',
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
    backgroundColor: '#10B981',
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
    borderColor: '#10B981',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  secondaryButtonText: {
    color: '#10B981',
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
    color: '#10B981',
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
    color: '#10B981',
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
    color: '#10B981',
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
    backgroundColor: '#10B981',
    borderColor: '#10B981',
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
  phaseLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  waitingText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  playerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  playerChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
  },
  playerChipSelected: {
    backgroundColor: '#10B981',
  },
  playerChipText: {
    fontSize: 14,
    color: '#fff',
  },
  questionCard: {
    padding: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    marginBottom: 16,
  },
  questionText: {
    fontSize: 20,
    color: '#fff',
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: '600',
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
  answerButton: {
    backgroundColor: '#10B981',
  },
  drinkButton: {
    backgroundColor: '#EF4444',
  },
  responseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultsLabel: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  resultsContainer: {
    marginTop: 16,
  },
  finalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 24,
  },
});