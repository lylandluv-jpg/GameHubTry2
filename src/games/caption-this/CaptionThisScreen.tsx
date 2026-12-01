import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExitModal from '../../components/ExitModal';
import { theme } from '../../systems/ThemeSystem';
import {
  beginWriting,
  castVote,
  confirmHandoff,
  createGame,
  lockPhoto,
  nextRound,
  publicView,
  resetGame,
  startVoting,
  submitCaption
} from './CaptionThisEngine';
import { CaptionScene, CaptionSource, CaptionThisConfig, CaptionThisGameState, CaptionThisPublicView } from './CaptionThisTypes';
import { MAX_ROUNDS, MIN_ROUNDS, PHOTO_NOTE_LIMIT } from './CaptionThisUtils';
import { captionPalette } from './palette';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function parseConfig(params: Record<string, string | string[] | undefined>): CaptionThisConfig | null {
  try {
    const players = JSON.parse(readParam(params.players)) as { id: string; name: string }[];
    const rounds = Number(readParam(params.rounds));
    const source = readParam(params.source) === 'photo' ? 'photo' : 'emoji';
    if (!Array.isArray(players)) {
      return null;
    }
    if (!Number.isInteger(rounds) || rounds < MIN_ROUNDS || rounds > MAX_ROUNDS) {
      return null;
    }
    return { players, totalRounds: rounds, source };
  } catch {
    return null;
  }
}

export default function CaptionThisScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const config = useMemo(
    () => parseConfig(params),
    [params.players, params.rounds, params.source]
  );
  const [state, setState] = useState<CaptionThisGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [photoNote, setPhotoNote] = useState('');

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
      setError(caught instanceof Error ? caught.message : 'Could not start Caption This.');
    }
  }, [config]);

  const leave = () => {
    setExitOpen(false);
    router.replace('/dashboard' as never);
  };

  if (error || !state) {
    return (
      <LinearGradient colors={[captionPalette.dark, captionPalette.deep]} style={styles.fill}>
        <SafeAreaView style={styles.centered}>
          <Text style={styles.title}>Caption This</Text>
          <Text style={styles.body}>{error ?? 'Setting the scene...'}</Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Back</Text>
          </Pressable>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const view = publicView(state);
  const act = (update: (current: CaptionThisGameState) => CaptionThisGameState) => {
    try {
      setState(current => (current ? update(current) : current));
    } catch (caught) {
      Alert.alert('Try again', caught instanceof Error ? caught.message : 'That move did not work.');
    }
  };

  const sendCaption = () => {
    try {
      setState(current => (current ? submitCaption(current, draft) : current));
      setDraft('');
    } catch (caught) {
      Alert.alert('Try again', caught instanceof Error ? caught.message : 'Write a caption first.');
    }
  };

  const showPhoto = () => {
    try {
      setState(current => (current ? lockPhoto(current, photoNote) : current));
      setPhotoNote('');
      setDraft('');
    } catch (caught) {
      Alert.alert('Try again', caught instanceof Error ? caught.message : 'Show the photo first.');
    }
  };

  return (
    <LinearGradient colors={[captionPalette.dark, captionPalette.ink]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.topBar}>
          <Pressable onPress={() => setExitOpen(true)}>
            <Text style={styles.back}>Main menu</Text>
          </Pressable>
          <Text style={styles.round}>
            {view.phase === 'GAME_OVER' ? 'Final' : `Round ${view.currentRound} / ${view.totalRounds}`}
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {view.phase === 'SCENE' && (
            <SceneIntro
              view={view}
              photoNote={photoNote}
              onChangeNote={setPhotoNote}
              onStart={() => {
                setDraft('');
                if (view.source === 'photo') {
                  showPhoto();
                  return;
                }
                act(beginWriting);
              }}
            />
          )}
          {(view.phase === 'WRITE_HANDOFF' || view.phase === 'VOTE_HANDOFF') && (
            <Handoff
              view={view}
              onReady={() => {
                setDraft('');
                act(confirmHandoff);
              }}
            />
          )}
          {view.phase === 'WRITE' && (
            <WriteCard view={view} draft={draft} onChange={setDraft} onSubmit={sendCaption} />
          )}
          {view.phase === 'READ' && <ReadCard view={view} onVote={() => act(startVoting)} />}
          {view.phase === 'VOTE' && (
            <VoteCard view={view} onVote={captionId => act(current => castVote(current, captionId))} />
          )}
          {view.phase === 'RESULT' && (
            <ResultCard
              view={view}
              onNext={() => {
                setDraft('');
                setPhotoNote('');
                act(nextRound);
              }}
            />
          )}
          {view.phase === 'GAME_OVER' && (
            <GameOver
              view={view}
              onAgain={() => {
                setPhotoNote('');
                setState(current => (current ? resetGame(current) : current));
              }}
              onMenu={() => setExitOpen(true)}
            />
          )}
        </ScrollView>
        <ExitModal visible={exitOpen} onCancel={() => setExitOpen(false)} onConfirm={leave} />
      </SafeAreaView>
    </LinearGradient>
  );
}

function SceneStage({ scene, source }: { scene: CaptionScene; source: CaptionSource }) {
  return (
    <View style={styles.stage}>
      <Text style={styles.emojis}>{scene.emojis || '📷'}</Text>
      <Text style={styles.setting}>
        {scene.setting || (source === 'photo' ? 'Hold the photo up so everyone can see it.' : '')}
      </Text>
    </View>
  );
}

function SceneIntro({
  view,
  photoNote,
  onChangeNote,
  onStart
}: {
  view: CaptionThisPublicView;
  photoNote: string;
  onChangeNote: (value: string) => void;
  onStart: () => void;
}) {
  const photo = view.source === 'photo';
  return (
    <View>
      <Text style={styles.kicker}>{photo ? 'SHOW THE PHOTO' : 'THE SCENE'}</Text>
      <SceneStage scene={view.scene} source={view.source} />
      {photo ? (
        <TextInput
          value={photoNote}
          onChangeText={onChangeNote}
          placeholder="Optional note, like “the dog on the couch”"
          placeholderTextColor="rgba(255,255,255,0.45)"
          style={styles.input}
          maxLength={PHOTO_NOTE_LIMIT}
        />
      ) : (
        <Text style={styles.body}>Everyone will write a caption. Nobody sees the others until the vote.</Text>
      )}
      <Pressable style={styles.primary} onPress={onStart}>
        <Text style={styles.primaryText}>{photo ? 'Everyone has seen it' : 'Write captions'}</Text>
      </Pressable>
    </View>
  );
}

function Handoff({ view, onReady }: { view: CaptionThisPublicView; onReady: () => void }) {
  const name = view.activePlayer?.name ?? 'the next player';
  const voting = view.phase === 'VOTE_HANDOFF';
  return (
    <View style={styles.block}>
      <Text style={styles.kicker}>PASS THE PHONE TO</Text>
      <Text style={styles.hero}>{name}</Text>
      <Text style={styles.body}>
        {voting
          ? `${name} votes in private. Names stay off the captions.`
          : `Only ${name} should see the next screen.`}
      </Text>
      <Pressable style={styles.primary} onPress={onReady}>
        <Text style={styles.primaryText}>Ready</Text>
      </Pressable>
    </View>
  );
}

function WriteCard({
  view,
  draft,
  onChange,
  onSubmit
}: {
  view: CaptionThisPublicView;
  draft: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, caption this</Text>
      <SceneStage scene={view.scene} source={view.source} />
      <TextInput
        value={draft}
        onChangeText={onChange}
        placeholder="Write the caption"
        placeholderTextColor="rgba(255,255,255,0.45)"
        style={styles.input}
        maxLength={view.characterLimit}
        multiline
      />
      <Text style={styles.count}>{draft.trim().length} / {view.characterLimit}</Text>
      <Pressable style={styles.primary} onPress={onSubmit}>
        <Text style={styles.primaryText}>Lock it in</Text>
      </Pressable>
    </View>
  );
}

function ReadCard({ view, onVote }: { view: CaptionThisPublicView; onVote: () => void }) {
  return (
    <View>
      <Text style={styles.kicker}>READ THEM OUT</Text>
      <SceneStage scene={view.scene} source={view.source} />
      {view.captions.map((caption, index) => (
        <View key={caption.id} style={styles.card}>
          <Text style={styles.cardLabel}>Caption {index + 1}</Text>
          <Text style={styles.answer}>{caption.text}</Text>
        </View>
      ))}
      <Pressable style={styles.primary} onPress={onVote}>
        <Text style={styles.primaryText}>Vote in private</Text>
      </Pressable>
    </View>
  );
}

function VoteCard({ view, onVote }: { view: CaptionThisPublicView; onVote: (captionId: string) => void }) {
  return (
    <View>
      <Text style={styles.kicker}>{view.activePlayer?.name}, pick the best</Text>
      <Text style={styles.body}>You cannot vote for your own caption.</Text>
      {view.captions.map((caption, index) => (
        <Pressable
          key={caption.id}
          style={[styles.card, caption.ownedByVoter && styles.cardOff]}
          disabled={caption.ownedByVoter}
          onPress={() => onVote(caption.id)}
        >
          <Text style={styles.cardLabel}>{caption.ownedByVoter ? 'Your caption' : `Caption ${index + 1}`}</Text>
          <Text style={styles.answer}>{caption.text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function ResultCard({ view, onNext }: { view: CaptionThisPublicView; onNext: () => void }) {
  const last = view.currentRound >= view.totalRounds;
  const top = Math.max(...view.captions.map(caption => caption.votes ?? 0));
  const ranked = [...view.captions].sort((left, right) => (right.votes ?? 0) - (left.votes ?? 0));
  return (
    <View>
      <Text style={styles.kicker}>THE ROOM VOTED</Text>
      <SceneStage scene={view.scene} source={view.source} />
      {ranked.map(caption => (
        <View key={caption.id} style={styles.card}>
          <Text style={styles.cardLabel}>{caption.authorName} · {caption.votes} {caption.votes === 1 ? 'vote' : 'votes'}</Text>
          <Text style={styles.answer}>{caption.text}</Text>
          {caption.votes === top && top > 0 ? <Text style={styles.winnerMark}>Best caption</Text> : null}
        </View>
      ))}
      <ScoreList view={view} />
      <Pressable style={styles.primary} onPress={onNext}>
        <Text style={styles.primaryText}>{last ? 'See the winner' : 'Next scene'}</Text>
      </Pressable>
    </View>
  );
}

function GameOver({
  view,
  onAgain,
  onMenu
}: {
  view: CaptionThisPublicView;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const names = view.winners.map(winner => winner.name);
  const headline = !view.anyoneScored
    ? 'Nobody got a vote.'
    : names.length > 1
      ? `${names.join(' and ')} share the win.`
      : `${names[0]} wrote the best captions.`;
  return (
    <View>
      <Text style={styles.kicker}>CAPTION THIS</Text>
      <Text style={styles.heroSmall}>{headline}</Text>
      <ScoreList view={view} />
      <Pressable style={styles.primary} onPress={onAgain}>
        <Text style={styles.primaryText}>Play again</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onMenu}>
        <Text style={styles.secondaryText}>Main menu</Text>
      </Pressable>
    </View>
  );
}

function ScoreList({ view }: { view: CaptionThisPublicView }) {
  return (
    <View style={styles.card}>
      {view.leaderboard.map(entry => (
        <View key={entry.id} style={styles.scoreRow}>
          <Text style={styles.scoreName}>{entry.rank}. {entry.name}</Text>
          <Text style={styles.scoreValue}>{entry.score}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', padding: theme.spacing.lg },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm
  },
  back: { color: '#FFFFFF', fontWeight: '700' },
  round: { color: captionPalette.gold, fontWeight: '700' },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center'
  },
  block: { paddingTop: theme.spacing.lg },
  kicker: {
    color: captionPalette.gold,
    fontWeight: '800',
    letterSpacing: 1.2,
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  title: {
    ...theme.typography.h1,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  hero: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  heroSmall: {
    ...theme.typography.h2,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: theme.spacing.md
  },
  body: {
    ...theme.typography.body,
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    marginBottom: theme.spacing.lg
  },
  stage: {
    backgroundColor: captionPalette.card,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    alignItems: 'center'
  },
  emojis: { fontSize: 64, textAlign: 'center', marginBottom: theme.spacing.md },
  setting: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', textAlign: 'center', lineHeight: 26 },
  card: {
    backgroundColor: captionPalette.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    width: '100%',
    alignSelf: 'stretch'
  },
  cardOff: { opacity: 0.45 },
  cardLabel: {
    color: captionPalette.gold,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center'
  },
  answer: { color: '#FFFFFF', fontSize: 18, textAlign: 'center', fontWeight: '700' },
  winnerMark: {
    color: captionPalette.ink,
    backgroundColor: captionPalette.gold,
    alignSelf: 'center',
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.full,
    fontWeight: '800',
    overflow: 'hidden'
  },
  input: {
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.borderRadius.md,
    minHeight: 96,
    padding: theme.spacing.md,
    textAlignVertical: 'top',
    marginBottom: theme.spacing.sm
  },
  count: {
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'right',
    marginBottom: theme.spacing.md
  },
  primary: {
    backgroundColor: captionPalette.deep,
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginBottom: theme.spacing.md
  },
  primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  secondary: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: theme.borderRadius.full,
    paddingVertical: theme.spacing.md,
    alignItems: 'center'
  },
  secondaryText: { color: '#FFFFFF', fontWeight: '700' },
  scoreRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6
  },
  scoreName: { color: '#FFFFFF', fontWeight: '700', flexShrink: 1, paddingRight: 12 },
  scoreValue: { color: captionPalette.gold, fontWeight: '800' }
});
