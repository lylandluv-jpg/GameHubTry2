// Start Up or Scam Game
// Adapted from provided React code for React Native SDK 54

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions
} from 'react-native';
import { useRouter } from 'expo-router';
import { theme } from '../src/systems/ThemeSystem';
import AnimatedButton from '../src/components/AnimatedButton';
import { useGameSession } from '../src/systems/GameSessionContext';
import { getRandomItems, StartupOrScamContent } from '../src/games/startup-or-scam/content';

const { width, height } = Dimensions.get('window');

const PACKS = [
  { id: 'classic', name: 'Classic Startups' },
  { id: 'tech-gadgets', name: 'Tech Gadgets' },
  { id: 'health', name: 'Health & Wellness' },
  { id: 'ai-future', name: 'AI & Future' },
  { id: 'weird-wild', name: 'Weird & Wild' },
];

type Stage = "CATEGORY_SELECT" | "INTRO" | "GAME" | "END";

export default function StartupOrScamGame() {
  const router = useRouter();
  const { selectedCategories } = useGameSession();
  const [stage, setStage] = useState<Stage>("CATEGORY_SELECT");
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [data, setData] = useState<StartupOrScamContent[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [timeLeft, setTimeLeft] = useState(15);

  const introAnim = useRef(new Animated.Value(0)).current;
  const timerWidthAnim = useRef(new Animated.Value(1)).current;
  const backgroundFlashAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (selectedCategories && selectedCategories.length > 0) {
      const pack = selectedCategories[0];
      setSelectedPack(pack);
      const gameData = getRandomItems([pack], 5);
      setData(gameData);
      setStage("INTRO");
    }
  }, [selectedCategories]);

  useEffect(() => {
    if (stage === "INTRO") {
      Animated.timing(introAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true
      }).start();

      const timer = setTimeout(() => setStage("GAME"), 2500);
      return () => clearTimeout(timer);
    }
  }, [stage]);

  /* ---------- TIMER ---------- */
  useEffect(() => {
    if (stage !== "GAME" || revealed) return;
    if (timeLeft === 0) {
      reveal(false);
      return;
    }
    const t = setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, revealed, stage]);

  useEffect(() => {
    Animated.timing(timerWidthAnim, {
      toValue: timeLeft / 15,
      duration: 1000,
      useNativeDriver: false
    }).start();
  }, [timeLeft]);

  /* ---------- LOGIC ---------- */

  const reveal = (correct: boolean) => {
    setRevealed(true);
    setIsCorrect(correct);
    if (correct) setScore((s) => s + 1);

    // Background flash
    Animated.sequence([
      Animated.timing(backgroundFlashAnim, {
        toValue: 0.2,
        duration: 200,
        useNativeDriver: false
      }),
      Animated.timing(backgroundFlashAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false
      })
    ]).start();
  };

  const answer = (choice: boolean) => {
    if (revealed) return;
    const currentCard = data[index];
    reveal(currentCard.isReal === choice);
  };

  const next = () => {
    Animated.timing(cardAnim, {
      toValue: -width,
      duration: 200,
      useNativeDriver: true
    }).start(() => {
      setRevealed(false);
      setIsCorrect(null);
      setTimeLeft(15);

      if (index === data.length - 1) {
        setStage("END");
      } else {
        setIndex((i) => i + 1);
      }

      Animated.spring(cardAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 7
      }).start();
    });
  };

  /* ---------- RENDER ---------- */

  const selectedPackName = PACKS.find(p => p.id === selectedPack)?.name || 'Category';

  if (stage === "CATEGORY_SELECT") {
    return (
      <View style={styles.container}>
        <View style={styles.categoryContainer}>
          <Text style={styles.categoryTitle}>Choose a Category</Text>
          <Text style={styles.categorySubtitle}>Select one category to play</Text>
          <View style={styles.categoryList}>
            {PACKS.map((pack) => (
              <TouchableOpacity
                key={pack.id}
                style={styles.categoryItem}
                onPress={() => {
                  setSelectedPack(pack.id);
                  const gameData = getRandomItems([pack.id], 5);
                  setData(gameData);
                  setStage("INTRO");
                }}
              >
                <Text style={styles.categoryItemText}>{pack.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    );
  }

  if (stage === "INTRO") {
    return (
      <View style={styles.container}>
        <Animated.Text
          style={[
            styles.introText,
            {
              opacity: introAnim,
              transform: [{
                scale: introAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.8, 1]
                })
              }]
            }
          ]}
        >
          Are you a good shark? 🦈
        </Animated.Text>
      </View>
    );
  }

  if (stage === "END") {
    const verdict =
      score <= 2
        ? "You just lost your life savings on a rug pull. 💸"
        : score <= 4
        ? "You are a decent Angel Investor. 📈"
        : "You are the next Elon Musk. 🚀";

    return (
      <View style={styles.container}>
        <View style={styles.endContainer}>
          <Text style={styles.endTitle}>Investment Return</Text>
          <Text style={styles.scoreText}>{score} <Text style={styles.scoreTotal}>/ {data.length}</Text></Text>
          <Text style={styles.verdictText}>{verdict}</Text>

          <AnimatedButton
            title="Restart Pitch"
            onPress={() => {
              if (selectedPack) {
                const gameData = getRandomItems([selectedPack], 5);
                setData(gameData);
              }
              setIndex(0);
              setScore(0);
              setStage("GAME");
              setTimeLeft(15);
              setRevealed(false);
            }}
            variant="primary"
            style={styles.playAgainButton}
          />
        </View>
      </View>
    );
  }

return (
    <View style={styles.container}>
      {data.length === 0 ? (
        <Text style={styles.introText}>Loading...</Text>
      ) : (
        <>
          {/* BACKGROUND FLASH */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.flashOverlay,
              {
                backgroundColor: isCorrect ? '#00E676' : '#FF4D4D',
                opacity: backgroundFlashAnim
              }
            ]}
          />

          {/* TIMER BAR */}
          <View pointerEvents="none" style={styles.timerBar}>
            <Animated.View
              style={[
                styles.timerFill,
                {
                  width: timerWidthAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%']
                  }),
                  backgroundColor: timeLeft < 5 ? '#FF4D4D' : '#00E676'
                }
              ]}
            />
          </View>

          {/* CARD */}
          <View style={styles.cardContainer}>
            <Animated.View
              pointerEvents="box-none"
              style={[
                styles.card,
                {
                  transform: [{ translateX: cardAnim }]
                }
              ]}
            >
              {/* Header */}
              <View style={styles.cardHeader}>
                <Text style={styles.cardHeaderText}>PITCH DECK {index + 1}/{data.length}</Text>
                <Text style={styles.timerText}>⏱️ {timeLeft}s</Text>
              </View>

              {/* Content */}
              <View style={styles.cardContent}>
                <View style={styles.ideaIcon}>
                  <Text style={styles.lightningEmoji}>⚡</Text>
                </View>
                <Text style={styles.ideaLabel}>{selectedPackName}</Text>
                <Text style={styles.statementText}>"{data[index].statement}"</Text>
              </View>

              {/* Footer / Interaction */}
              <View style={styles.cardFooter}>
                {revealed ? (
                  <View style={styles.revealContainer}>
                    <View style={[
                      styles.resultBox,
                      { borderColor: isCorrect ? '#00E676' : '#FF4D4D' }
                    ]}>
                      <Text style={[
                        styles.resultText,
                        { color: isCorrect ? '#00E676' : '#FF4D4D' }
                      ]}>
                        {isCorrect ? '✅ CORRECT' : '❌ WRONG'}
                      </Text>
                      <Text style={styles.answerText}>{data[index].answer}</Text>
                    </View>

                    <Text style={styles.continueText}>Tap to continue</Text>

                    <TouchableOpacity
                      style={styles.tapButton}
                      onPress={next}
                      activeOpacity={0.7}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Text style={styles.tapButtonText}>Continue</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.buttonContainer}>
                    <TouchableOpacity
                      style={[styles.answerButton, styles.realButton]}
                      onPress={() => answer(true)}
                      activeOpacity={0.7}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Text style={styles.answerButtonText}>🦄 REAL START-UP</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.answerButton, styles.scamButton]}
                      onPress={() => answer(false)}
                      activeOpacity={0.7}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Text style={styles.answerButtonText}>🤡 SCAM / FICTION</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </Animated.View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0E0E14',
    justifyContent: 'center',
    alignItems: 'center'
  },
  introText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#00E676',
    textAlign: 'center',
    paddingHorizontal: 20
  },
  endContainer: {
    backgroundColor: '#1B1B26',
    padding: 40,
    borderRadius: 24,
    alignItems: 'center',
    maxWidth: 400,
    width: '90%'
  },
  endTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center'
  },
  scoreText: {
    color: '#00E676',
    fontSize: 64,
    fontWeight: '900',
    marginBottom: 16
  },
  scoreTotal: {
    color: '#FFFFFF',
    fontSize: 24,
    opacity: 0.3
  },
  verdictText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 32
  },
  playAgainButton: {
    paddingVertical: 16,
    paddingHorizontal: 32
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10
  },
  timerBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: '#222'
  },
  timerFill: {
    height: '100%'
  },
  cardContainer: {
    width: '100%',
    maxWidth: 400,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
    height: 650
  },
  card: {
    backgroundColor: '#1B1B26',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    height: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#FFFFFF10'
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF10'
  },
  cardHeaderText: {
    color: '#FFFFFF40',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 2,
    textTransform: 'uppercase'
  },
  timerText: {
    color: '#00E676',
    fontSize: 12,
    fontWeight: 'bold'
  },
  cardContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  ideaIcon: {
    backgroundColor: '#FFFFFF10',
    borderRadius: 50,
    width: 64,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16
  },
  lightningEmoji: {
    fontSize: 32
  },
  ideaLabel: {
    color: '#00E676',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 16,
    textTransform: 'uppercase'
  },
  statementText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 32
  },
  cardFooter: {
    minHeight: 200,
    justifyContent: 'flex-end',
    zIndex: 1
  },
  buttonContainer: {
    gap: 12,
    zIndex: 1
  },
  answerButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    width: '100%',
    zIndex: 2
  },
  realButton: {
    backgroundColor: '#00E676'
  },
  scamButton: {
    backgroundColor: '#FF4D4D'
  },
  answerButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900'
  },
  revealContainer: {
    alignItems: 'center',
    zIndex: 1
  },
  resultBox: {
    backgroundColor: '#FFFFFF10',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 2,
    width: '100%'
  },
  resultText: {
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 8,
    textAlign: 'center'
  },
  answerText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24
  },
  continueText: {
    color: '#FFFFFF30',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    textTransform: 'uppercase'
  },
  tapButton: {
    backgroundColor: '#FFFFFF10',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    zIndex: 2
  },
  tapButtonText: {
    color: '#FFFFFF60',
    fontSize: 14,
    fontWeight: 'bold'
  },
  categoryContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  categoryTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 8,
    textAlign: 'center'
  },
  categorySubtitle: {
    color: '#FFFFFF60',
    fontSize: 16,
    marginBottom: 32,
    textAlign: 'center'
  },
  categoryList: {
    width: '100%',
    maxWidth: 400,
    gap: 12
  },
  categoryItem: {
    backgroundColor: '#1B1B26',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF20'
  },
  categoryItemText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600'
  }
});