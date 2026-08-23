/**
 * Multiplayer Startup or Scam – Example game using the reusable Multiplayer API.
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

const PACKS = [
  { id: 'classic', name: 'Classic Startups' },
  { id: 'tech-gadgets', name: 'Tech Gadgets' },
  { id: 'health', name: 'Health & Wellness' },
  { id: 'ai-future', name: 'AI & Future' },
  { id: 'weird-wild', name: 'Weird & Wild' },
];

export default function MultiplayerStartupOrScamScreen() {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>('lobby');
  const [playerName, setPlayerName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [selectedPack, setSelectedPack] = useState<string>('classic');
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
      await Multiplayer.createRoom('startup-or-scam', name);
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

  if (screen === 'lobby') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Startup or Scam (Online)</Text>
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
  const phase = (gameState?.phase as string) || 'show_idea';
  const currentIdea = gameState?.currentIdea as { statement: string; isReal: boolean; answer: string } | undefined;
  const playerResponses = (gameState?.playerResponses as Record<string, boolean>) ?? {};
  const isHost = Multiplayer.isHost();
  const hasResponded = playerResponses[roomState.playerId ?? ''] !== undefined;
  const selectedPackName = PACKS.find(p => p.id === gameState?.selectedPack)?.name || 'Category';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Startup or Scam</Text>
      {actionError ? <Text style={styles.error}>{actionError}</Text> : null}

      {phase === 'show_idea' && (
        <View style={styles.gameSection}>
          <Text style={styles.ideaLabel}>{selectedPackName}</Text>
          <View style={styles.ideaCard}>
            <Text style={styles.ideaText}>"{currentIdea?.statement}"</Text>
          </View>
          {!hasResponded && (
            <View style={styles.responseRow}>
              <Pressable
                style={[styles.responseButton, styles.realButton]}
                onPress={() => sendAction({ type: 'respond', isReal: true })}
              >
                <Text style={styles.responseButtonText}>🦄 REAL START-UP</Text>
              </Pressable>
              <Pressable
                style={[styles.responseButton, styles.scamButton]}
                onPress={() => sendAction({ type: 'respond', isReal: false })}
              >
                <Text style={styles.responseButtonText}>🤡 SCAM / FICTION</Text>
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
          <View style={styles.ideaCard}>
            <Text style={styles.ideaText}>"{currentIdea?.statement}"</Text>
          </View>
          <View style={styles.answerCard}>
            <Text style={styles.answerText}>{currentIdea?.answer}</Text>
          </View>
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsTitle}>Player Answers:</Text>
            {players.map((p) => {
              const isRealChoice = playerResponses[p.id];
              return (
                <View key={p.id} style={styles.resultRow}>
                  <Text style={styles.resultPlayerName}>{p.name}</Text>
                  <Text style={[
                    styles.resultBadge,
                    isRealChoice ? styles.resultBadgeReal : styles.resultBadgeScam
                  ]}>
                    {isRealChoice ? '🦄 Real' : '🤡 Scam'}
                  </Text>
                </View>
              );
            })}
          </View>
          {isHost && (
            <Pressable
              style={styles.primaryButton}
              onPress={() => sendAction({ type: 'next_idea' })}
            >
              <Text style={styles.primaryButtonText}>Next Idea</Text>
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
            <Text style={styles.finalTitle}>Investment Round Complete!</Text>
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
    backgroundColor: '#0E0E14',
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
    backgroundColor: '#00E676',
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
    borderColor: '#00E676',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  secondaryButtonText: {
    color: '#00E676',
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
    color: '#00E676',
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
    color: '#00E676',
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
    color: '#00E676',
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
    backgroundColor: '#00E676',
    borderColor: '#00E676',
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
  ideaLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#00E676',
    letterSpacing: 2,
    marginBottom: 16,
    textTransform: 'uppercase',
  },
  ideaCard: {
    padding: 24,
    backgroundColor: '#1B1B26',
    borderRadius: 16,
    marginBottom: 16,
  },
  ideaText: {
    fontSize: 24,
    color: '#fff',
    textAlign: 'center',
    lineHeight: 32,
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
  realButton: {
    backgroundColor: '#00E676',
  },
  scamButton: {
    backgroundColor: '#FF4D4D',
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
    backgroundColor: '#1B1B26',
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
  resultBadgeReal: {
    backgroundColor: '#00E676',
    color: '#fff',
  },
  resultBadgeScam: {
    backgroundColor: '#FF4D4D',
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