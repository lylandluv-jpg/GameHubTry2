import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  confirmHandoff,
  createGame,
  publicView,
  resetGame,
  submitSentence
} from './StoryEngine';
import { readStory, stopReading } from './readStory';
import { StoryConfig, StoryGameState, StoryPublicView } from './StoryTypes';
import { MAX_LAPS, MAX_SENTENCE_LENGTH, MIN_LAPS } from './StoryUtils';
import { storyPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): StoryConfig | null {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const laps = Number(readParam(params.laps));
    if (!Array.isArray(players)) {
      return null;
    }
    if (!Number.isInteger(laps) || laps < MIN_LAPS || laps > MAX_LAPS) {
      return null;
    }
    return { players, laps };
  } catch {
    return null;
  }
}

export default function StoryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(() => parseConfig(params), [params.players, params.laps]);
  const [state, setState] = useState<StoryGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [reading, setReading] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const startedRead = useRef(false);

  useEffect(() => {
    if (!config) {
      setError('This game setup is missing. Go back and start again.');
      setState(null);
      return;
    }
    try {
      setState(createGame(config));
      setError(null);
    } catch (caught) {
      setState(null);
      setError(caught instanceof Error ? caught.message : 'Could not start Finish the Story.');
    }
  }, [config]);

  const view = state ? publicView(state) : null;

  useEffect(() => {
    if (!view || view.phase !== 'READ') {
      startedRead.current = false;
      return;
    }
    if (startedRead.current) {
      return;
    }
    startedRead.current = true;
    setReading(true);
    readStory(view.story, () => setReading(false));
  }, [view?.phase, view?.story]);

  useEffect(() => () => stopReading(), []);

  const leave = () => {
    stopReading();
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state || !view) {
    return (
      <LinearGradient colors={[storyPalette.dark, storyPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Finish the Story</Text>
          <Text style={styles.body}>{error ?? 'Opening the book...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const act = (update: (current: StoryGameState) => StoryGameState) => {
    try {
      const next = update(state);
      setMessage(null);
      setDraft('');
      setState(next);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Try again.');
    }
  };

  return (
    <LinearGradient colors={[storyPalette.dark, '#0E0A08']} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.topBar}>
            <Pressable onPress={() => setExitOpen(true)}>
              <Text style={styles.back}>Main menu</Text>
            </Pressable>
            <Text style={styles.round}>
              {view.phase === 'READ' ? 'The end' : `Sentence ${view.turnNumber} / ${view.totalTurns}`}
            </Text>
          </View>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {view.phase === 'HANDOFF' && (
              <View>
                <Text style={styles.kicker}>PASS THE PHONE TO</Text>
                <Text style={styles.hero}>{view.activePlayer?.name}</Text>
                <Text style={styles.body}>
                  Add one sentence to the story. The page so far stays hidden until you are holding the phone.
                </Text>
                <Pressable style={styles.primary} onPress={() => act(confirmHandoff)}>
                  <Text style={styles.primaryText}>I'm ready</Text>
                </Pressable>
              </View>
            )}
            {view.phase === 'WRITE' && (
              <WriteTurn
                view={view}
                draft={draft}
                message={message}
                onChange={setDraft}
                onSubmit={() => act(current => submitSentence(current, draft))}
              />
            )}
            {view.phase === 'READ' && (
              <Finale
                view={view}
                reading={reading}
                onRead={() => {
                  setReading(true);
                  readStory(view.story, () => setReading(false));
                }}
                onStop={() => {
                  stopReading();
                  setReading(false);
                }}
                onAgain={() => {
                  stopReading();
                  setReading(false);
                  setState(current => (current ? resetGame(current) : current));
                }}
                onMenu={() => setExitOpen(true)}
              />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
        <ExitModal visible={exitOpen} onCancel={() => setExitOpen(false)} onConfirm={leave} />
      </SafeAreaView>
    </LinearGradient>
  );
}

function WriteTurn({
  view,
  draft,
  message,
  onChange,
  onSubmit
}: {
  view: StoryPublicView;
  draft: string;
  message: string | null;
  onChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, one sentence</Text>
      <View style={styles.paper}>
        {view.lines.map((line, index) => (
          <Text key={`${line.author}-${index}`} style={styles.paperLine}>
            <Text style={styles.paperAuthor}>{line.author}. </Text>
            {line.text}
          </Text>
        ))}
      </View>
      <TextInput
        value={draft}
        onChangeText={onChange}
        placeholder="Add the next sentence"
        placeholderTextColor="rgba(255,255,255,0.4)"
        style={styles.input}
        multiline
        maxLength={MAX_SENTENCE_LENGTH}
        autoCapitalize="sentences"
      />
      {message ? <Text style={styles.error}>{message}</Text> : null}
      <Pressable style={styles.primary} onPress={onSubmit}>
        <Text style={styles.primaryText}>Add sentence</Text>
      </Pressable>
    </View>
  );
}

function Finale({
  view,
  reading,
  onRead,
  onStop,
  onAgain,
  onMenu
}: {
  view: StoryPublicView;
  reading: boolean;
  onRead: () => void;
  onStop: () => void;
  onAgain: () => void;
  onMenu: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>THE WHOLE STORY</Text>
      <Text style={styles.hero}>Read aloud</Text>
      <View style={styles.paper}>
        <Text style={styles.storyText}>{view.story}</Text>
      </View>
      {view.lines.filter(line => line.playerId).map((line, index) => (
        <Text key={`${line.author}-${index}`} style={styles.credit}>
          {line.author} wrote: {line.text}
        </Text>
      ))}
      <Pressable style={styles.primary} onPress={reading ? onStop : onRead}>
        <View style={styles.buttonRow}>
          <Ionicons name={reading ? 'stop' : 'volume-high'} size={18} color={storyPalette.ink} />
          <Text style={styles.primaryText}>{reading ? 'Stop reading' : 'Read it again'}</Text>
        </View>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onAgain}>
        <Text style={styles.secondaryText}>New story</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onMenu}>
        <Text style={styles.secondaryText}>Main menu</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centered: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm
  },
  back: { color: '#FFFFFF', fontWeight: '700' },
  round: { color: storyPalette.gold, fontWeight: '800' },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl
  },
  kicker: {
    color: storyPalette.gold,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: theme.spacing.sm
  },
  title: { ...theme.typography.h1, color: '#FFFFFF' },
  hero: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '800',
    marginBottom: theme.spacing.md
  },
  body: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: theme.spacing.md
  },
  paper: {
    backgroundColor: storyPalette.paper,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md
  },
  paperLine: {
    color: storyPalette.ink,
    fontSize: 17,
    lineHeight: 26,
    marginBottom: theme.spacing.sm
  },
  paperAuthor: { fontWeight: '800' },
  storyText: {
    color: storyPalette.ink,
    fontSize: 20,
    lineHeight: 30,
    fontWeight: '600'
  },
  credit: {
    color: 'rgba(255,255,255,0.75)',
    marginBottom: theme.spacing.xs
  },
  input: {
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    minHeight: 110,
    textAlignVertical: 'top',
    fontSize: 17,
    marginBottom: theme.spacing.sm
  },
  error: { color: '#FF8A7A', fontWeight: '700', marginBottom: theme.spacing.sm },
  primary: {
    backgroundColor: storyPalette.gold,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  primaryText: { color: storyPalette.ink, fontWeight: '800', fontSize: 16 },
  secondary: {
    borderColor: 'rgba(255,255,255,0.45)',
    borderWidth: 1,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm
  },
  secondaryText: { color: '#FFFFFF', fontWeight: '800' }
});
