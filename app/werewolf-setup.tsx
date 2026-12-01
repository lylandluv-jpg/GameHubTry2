import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Switch,
  KeyboardAvoidingView,
  Platform,
  Modal
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme, gameColors } from '../src/systems/ThemeSystem';
import { maxWerewolves } from '../src/games/werewolf/WerewolfEngine';

const accentColor = gameColors.werewolf;
const CARD_BG = '#1A1A1A';

const RULES = [
  'Pass the phone so each player sees only their own role.',
  'At night the werewolves pick a target, the Seer investigates, and the Doctor protects.',
  'At dawn the phone says who died. Then the living players vote in secret.',
  'Most votes is eliminated. A tie eliminates nobody.',
  'Village wins with no werewolves left. Werewolves win when they match the living village.'
];

export default function WerewolfSetupScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const [players, setPlayers] = useState<string[]>(['', '', '', '', '']);
  const [werewolfCount, setWerewolfCount] = useState(1);
  const [includeSeer, setIncludeSeer] = useState(true);
  const [includeDoctor, setIncludeDoctor] = useState(true);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wolfCap = maxWerewolves(players.length);
  const specials = (includeSeer ? 1 : 0) + (includeDoctor ? 1 : 0);
  const villagers = players.length - werewolfCount - specials;

  const handlePlayerNameChange = (index: number, name: string) => {
    const updated = [...players];
    updated[index] = name;
    setPlayers(updated);
    if (error) setError(null);
  };

  const handleAddPlayer = () => {
    if (players.length >= 12) return;
    setPlayers(prev => [...prev, '']);
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
      const newIndex = players.length;
      setTimeout(() => inputRefs.current[newIndex]?.focus(), 150);
    }, 100);
  };

  const handleRemovePlayer = (index: number) => {
    if (players.length <= 4) return;
    setPlayers(prev => {
      const next = prev.filter((_, i) => i !== index);
      setWerewolfCount(count => Math.min(count, Math.max(1, maxWerewolves(next.length))));
      return next;
    });
  };

  const handleStartGame = () => {
    const names = players.map(name => name.trim());
    const emptyCount = names.filter(name => name.length === 0).length;
    if (emptyCount > 0) {
      setError(emptyCount === 1 ? 'One player has no name' : `${emptyCount} players have no name`);
      return;
    }
    if (names.length < 4) {
      setError('Need at least 4 players');
      return;
    }
    const unique = new Set(names.map(name => name.toLowerCase()));
    if (unique.size !== names.length) {
      setError('Player names must be unique');
      return;
    }
    const cap = maxWerewolves(names.length);
    if (werewolfCount < 1 || werewolfCount > cap) {
      setError(`Use 1 to ${cap} werewolves for this table`);
      return;
    }
    if (werewolfCount + (includeSeer ? 1 : 0) + (includeDoctor ? 1 : 0) > names.length) {
      setError('Not enough players for the Seer and Doctor');
      return;
    }

    setError(null);
    router.push({
      pathname: '/werewolf',
      params: {
        players: JSON.stringify(names),
        werewolfCount: String(werewolfCount),
        seer: String(includeSeer),
        doctor: String(includeDoctor)
      }
    } as any);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={accentColor} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Werewolf</Text>
          <Pressable onPress={() => setShowRulesModal(true)} hitSlop={12} style={styles.helpButton}>
            <Ionicons name="help-circle-outline" size={22} color={theme.colors.textSecondary} />
          </Pressable>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.sectionLabel}>Add players</Text>
        <View style={styles.playersList}>
          {players.map((name, index) => (
            <View key={`player-${index}`} style={styles.playerRow}>
              <TextInput
                ref={(ref) => { inputRefs.current[index] = ref; }}
                style={styles.playerInput}
                value={name}
                onChangeText={(text) => handlePlayerNameChange(index, text)}
                placeholder={`Player ${index + 1}`}
                placeholderTextColor={theme.colors.textMuted}
                returnKeyType="next"
                onSubmitEditing={() => {
                  if (index < players.length - 1) inputRefs.current[index + 1]?.focus();
                }}
              />
              {players.length > 4 ? (
                <Pressable onPress={() => handleRemovePlayer(index)} style={styles.removePlayerButton} hitSlop={8}>
                  <Ionicons name="close-circle" size={20} color={theme.colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>

        <Text style={[styles.sectionLabel, { marginTop: 28 }]}>Adjust game settings</Text>
        <View style={styles.settingsCard}>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Werewolves</Text>
            <View style={styles.counterContainer}>
              <Pressable
                onPress={() => setWerewolfCount(count => Math.max(1, count - 1))}
                style={styles.counterButton}
              >
                <Ionicons name="remove" size={20} color={theme.colors.text} />
              </Pressable>
              <Text style={styles.counterValue}>{Math.min(werewolfCount, Math.max(wolfCap, 1))}</Text>
              <Pressable
                onPress={() => setWerewolfCount(count => Math.min(Math.max(wolfCap, 1), count + 1))}
                style={styles.counterButton}
              >
                <Ionicons name="add" size={20} color={theme.colors.text} />
              </Pressable>
            </View>
          </View>
          <View style={styles.settingDivider} />
          <View style={styles.advancedRow}>
            <View style={styles.advancedTextArea}>
              <Text style={styles.advancedTitle}>Seer</Text>
              <Text style={styles.advancedDescription}>
                Learns each night whether one player is a werewolf.
              </Text>
            </View>
            <Switch
              value={includeSeer}
              onValueChange={setIncludeSeer}
              trackColor={{ false: '#555', true: accentColor }}
              thumbColor="#fff"
            />
          </View>
          <View style={styles.settingDivider} />
          <View style={styles.advancedRow}>
            <View style={styles.advancedTextArea}>
              <Text style={styles.advancedTitle}>Doctor</Text>
              <Text style={styles.advancedDescription}>
                Protects one player each night. That player survives if chosen by the pack.
              </Text>
            </View>
            <Switch
              value={includeDoctor}
              onValueChange={setIncludeDoctor}
              trackColor={{ false: '#555', true: accentColor }}
              thumbColor="#fff"
            />
          </View>
        </View>

        <Text style={styles.rosterText}>
          {werewolfCount} Werewolf{werewolfCount === 1 ? '' : 's'}
          {includeSeer ? ', Seer' : ''}
          {includeDoctor ? ', Doctor' : ''}
          {villagers > 0 ? `, ${villagers} Villager${villagers === 1 ? '' : 's'}` : ''}
        </Text>
        <View style={{ height: 120 }} />
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.footerRow}>
          <Pressable style={styles.startButton} onPress={handleStartGame}>
            <Text style={styles.startButtonText}>Start Game</Text>
          </Pressable>
          <Pressable
            style={[styles.addPlayerButton, players.length >= 12 && styles.addPlayerButtonDisabled]}
            onPress={handleAddPlayer}
          >
            <Ionicons name="add" size={28} color={theme.colors.textSecondary} />
          </Pressable>
        </View>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>

      <Modal visible={showRulesModal} transparent animationType="fade" onRequestClose={() => setShowRulesModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowRulesModal(false)}>
          <Pressable style={styles.modalContent} onPress={(event) => event.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>How to Play</Text>
              <Pressable onPress={() => setShowRulesModal(false)} hitSlop={12}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {RULES.map((rule, index) => (
                <View key={rule} style={styles.modalRuleItem}>
                  <View style={styles.modalBullet}>
                    <Text style={styles.modalBulletText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.modalRuleText}>{rule}</Text>
                </View>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: theme.spacing.sm
  },
  backButton: {
    padding: theme.spacing.xs,
    width: 40
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: theme.colors.text
  },
  helpButton: {
    padding: 4
  },
  scrollView: {
    flex: 1
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md
  },
  sectionLabel: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
    fontWeight: '500'
  },
  playersList: {
    gap: theme.spacing.sm
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_BG,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 4,
    minHeight: 56
  },
  playerInput: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    paddingVertical: theme.spacing.sm
  },
  removePlayerButton: {
    padding: 6
  },
  settingsCard: {
    backgroundColor: CARD_BG,
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden'
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md
  },
  settingLabel: {
    fontSize: 15,
    color: theme.colors.text,
    fontWeight: '500',
    flex: 1
  },
  settingDivider: {
    height: 1,
    backgroundColor: '#333',
    marginHorizontal: theme.spacing.md
  },
  counterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  counterButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: theme.colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  counterValue: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
    minWidth: 24,
    textAlign: 'center'
  },
  advancedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    gap: 12
  },
  advancedTextArea: {
    flex: 1
  },
  advancedTitle: {
    fontSize: 15,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: 4
  },
  advancedDescription: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18
  },
  rosterText: {
    marginTop: theme.spacing.md,
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20
  },
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    paddingTop: theme.spacing.sm,
    backgroundColor: theme.colors.background
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md
  },
  startButton: {
    flex: 1,
    backgroundColor: accentColor,
    paddingVertical: 16,
    borderRadius: theme.borderRadius.full,
    alignItems: 'center'
  },
  startButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff'
  },
  addPlayerButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: theme.colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  addPlayerButtonDisabled: {
    opacity: 0.35
  },
  errorText: {
    fontSize: 13,
    color: accentColor,
    textAlign: 'center',
    marginTop: 8,
    fontWeight: '500'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg
  },
  modalContent: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    width: '100%',
    maxWidth: 380,
    maxHeight: '80%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text
  },
  modalRuleItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md
  },
  modalBullet: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: accentColor,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
    marginTop: 2
  },
  modalBulletText: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '700'
  },
  modalRuleText: {
    fontSize: 14,
    color: theme.colors.text,
    flex: 1,
    lineHeight: 20
  }
});
