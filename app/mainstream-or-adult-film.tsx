// Mainstream or Adult Film Game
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

/* ---------------- DATA ---------------- */

const DATA = [
  // Column 1 (ids 1-30)
  { id: 1, title: "Octopussy", isAdult: false, answer: "REAL MOVIE. James Bond film (1983)." },
  { id: 2, title: "The Da Vinci Load", isAdult: true, answer: "ADULT FILM. Parody of The Da Vinci Code." },
  { id: 3, title: "Deep Impact", isAdult: false, answer: "REAL MOVIE. Sci-Fi Disaster (1998). A comet threatens Earth. Starring Morgan Freeman." },
  { id: 4, title: "Glad-He-Ate-Her", isAdult: true, answer: "ADULT FILM. Parody of Gladiator." },
  { id: 5, title: "Snakes on a Plane", isAdult: false, answer: "REAL MOVIE. Action Comedy (2006). Samuel L. Jackson thriller." },
  { id: 6, title: "The Bare Wench Project", isAdult: true, answer: "ADULT FILM. Parody of The Blair Witch Project." },
  { id: 7, title: "Wet Hot American Summer", isAdult: false, answer: "REAL MOVIE. Comedy (2001). Camp comedy film." },
  { id: 8, title: "Saving Ryan's Privates", isAdult: true, answer: "ADULT FILM. Parody of Saving Private Ryan." },
  { id: 9, title: "Zack and Miri Make a Porno", isAdult: false, answer: "REAL MOVIE. Comedy (2008). Seth Rogen film." },
  { id: 10, title: "Jurassic Pork", isAdult: true, answer: "ADULT FILM. Parody of Jurassic Park." },
  { id: 11, title: "Pumping Iron", isAdult: false, answer: "REAL MOVIE. Documentary (1977). Arnold Schwarzenegger bodybuilding." },
  { id: 12, title: "Edward Penishands", isAdult: true, answer: "ADULT FILM. Parody of Edward Scissorhands." },
  { id: 13, title: "Shaft", isAdult: false, answer: "REAL MOVIE. Action (1971/2000). Blaxploitation classic." },
  { id: 14, title: "Men in Back", isAdult: true, answer: "ADULT FILM. Parody of Men in Black." },
  { id: 15, title: "The 40-Year-Old Virgin", isAdult: false, answer: "REAL MOVIE. Comedy (2005). Judd Apatow film." },
  { id: 16, title: "Star Whores", isAdult: true, answer: "ADULT FILM. Parody of Star Wars." },
  { id: 17, title: "Free Willy", isAdult: false, answer: "REAL MOVIE. Family Drama (1993). A boy befriends a killer whale." },
  { id: 18, title: "Forrest Hump", isAdult: true, answer: "ADULT FILM. Parody of Forrest Gump." },
  { id: 19, title: "Holes", isAdult: false, answer: "REAL MOVIE. Family Adventure (2003). Disney film based on novel." },
  { id: 20, title: "The Laying Game", isAdult: true, answer: "ADULT FILM. Parody of The Lying Game." },
  { id: 21, title: "Sausage Party", isAdult: false, answer: "REAL MOVIE. Animated Comedy (2016). Seth Rogen film." },
  { id: 22, title: "A Midsummer Night's Cream", isAdult: true, answer: "ADULT FILM. Parody of Shakespeare." },
  { id: 23, title: "Get Hard", isAdult: false, answer: "REAL MOVIE. Comedy (2015). Kevin Hart film." },
  { id: 24, title: "The Hills Have Size", isAdult: true, answer: "ADULT FILM. Parody of The Hills Have Eyes." },
  { id: 25, title: "Hard Candy", isAdult: false, answer: "REAL MOVIE. Thriller (2005). Ellen Page film." },
  { id: 26, title: "Indiana Bones and the Temple of Doon", isAdult: true, answer: "ADULT FILM. Parody of Indiana Jones." },
  { id: 27, title: "Blow", isAdult: false, answer: "REAL MOVIE. Biopic (2001). Johnny Depp as George Jung." },
  { id: 28, title: "Avatar: The Last Rearbender", isAdult: true, answer: "ADULT FILM. Parody of Avatar." },
  { id: 29, title: "Midnight Cowboy", isAdult: false, answer: "REAL MOVIE. Drama (1969). Jon Voight film." },
  { id: 30, title: "The Sex-Files", isAdult: true, answer: "ADULT FILM. Parody of The X-Files." },
  // Column 2 (ids 31-60)
  { id: 31, title: "The Godfather", isAdult: false, answer: "REAL MOVIE. Crime Drama (1972). Francis Ford Coppola classic." },
  { id: 32, title: "Forbidden Encounters", isAdult: true, answer: "ADULT FILM." },
  { id: 33, title: "Forrest Gump", isAdult: false, answer: "REAL MOVIE. Drama (1994). Tom Hanks classic." },
  { id: 34, title: "Secret Affairs 2", isAdult: true, answer: "ADULT FILM." },
  { id: 35, title: "The Shawshank Redemption", isAdult: false, answer: "REAL MOVIE. Drama (1994). Stephen King adaptation." },
  { id: 36, title: "Late Night Secrets", isAdult: true, answer: "ADULT FILM." },
  { id: 37, title: "The Prestige", isAdult: false, answer: "REAL MOVIE. Drama (2006). Christopher Nolan film." },
  { id: 38, title: "Hidden Desires 3", isAdult: true, answer: "ADULT FILM." },
  { id: 39, title: "Twilight", isAdult: false, answer: "REAL MOVIE. Romance (2008). Vampire teen romance." },
  { id: 40, title: "Office Secrets", isAdult: true, answer: "ADULT FILM." },
  { id: 41, title: "The Hunger Games", isAdult: false, answer: "REAL MOVIE. Sci-Fi (2012). Dystopian thriller." },
  { id: 42, title: "Doctor Strange", isAdult: false, answer: "REAL MOVIE. Marvel superhero film (2016)." },
  { id: 43, title: "The Maze Runner", isAdult: false, answer: "REAL MOVIE. Sci-Fi (2014). Young adult adaptation." },
  { id: 44, title: "The Notebook", isAdult: false, answer: "REAL MOVIE. Romance (2004). Ryan Gosling film." },
  { id: 45, title: "Indiana Bones and the Temple of Doon", isAdult: true, answer: "ADULT FILM. Parody of Indiana Jones." },
  { id: 46, title: "Thor", isAdult: false, answer: "REAL MOVIE. Marvel superhero film (2011)." },
  { id: 47, title: "Captain America: Civil War", isAdult: false, answer: "REAL MOVIE. Marvel superhero film (2016)." },
  { id: 48, title: "Guardians of the Galaxy", isAdult: false, answer: "REAL MOVIE. Marvel superhero film (2014)." },
  { id: 49, title: "Iron Man", isAdult: false, answer: "REAL MOVIE. Marvel superhero film (2008)." },
  { id: 50, title: "Naughty Office", isAdult: true, answer: "ADULT FILM." },
  { id: 51, title: "The Batman", isAdult: false, answer: "REAL MOVIE. DC superhero film (2022)." },
  { id: 52, title: "Hidden Nights", isAdult: true, answer: "ADULT FILM." },
  { id: 53, title: "Joker", isAdult: false, answer: "REAL MOVIE. DC film (2019). Joaquin Phoenix." },
  { id: 54, title: "Secret Fantasies", isAdult: true, answer: "ADULT FILM." },
  { id: 55, title: "Deadpool", isAdult: false, answer: "REAL MOVIE. Marvel superhero film (2016)." },
  { id: 56, title: "Midnight Lovers", isAdult: true, answer: "ADULT FILM." },
  { id: 57, title: "Logan", isAdult: false, answer: "REAL MOVIE. Marvel superhero film (2017)." },
  { id: 58, title: "Private Affairs", isAdult: true, answer: "ADULT FILM." },
  { id: 59, title: "Wonder Woman", isAdult: false, answer: "REAL MOVIE. DC superhero film (2017)." },
  { id: 60, title: "Temptation Nights", isAdult: true, answer: "ADULT FILM." },
  // Column 3 (ids 61-90)
  { id: 61, title: "The Hunger Games", isAdult: false, answer: "REAL MOVIE. Sci-Fi (2012). Dystopian thriller." },
  { id: 62, title: "Forbidden Nights 2", isAdult: true, answer: "ADULT FILM." },
  { id: 63, title: "Twilight", isAdult: false, answer: "REAL MOVIE. Romance (2008). Vampire teen romance." },
  { id: 64, title: "Secret Temptations", isAdult: true, answer: "ADULT FILM." },
  { id: 65, title: "The Fault in Our Stars", isAdult: false, answer: "REAL MOVIE. Romance (2014). Young adult adaptation." },
  { id: 66, title: "Naughty Secrets", isAdult: true, answer: "ADULT FILM." },
  { id: 67, title: "La La Land", isAdult: false, answer: "REAL MOVIE. Musical (2016). Ryan Gosling film." },
  { id: 68, title: "Hidden Affairs", isAdult: true, answer: "ADULT FILM." },
  { id: 69, title: "Us", isAdult: false, answer: "REAL MOVIE. Horror (2019). Jordan Peele film." },
  { id: 70, title: "Private Desires", isAdult: true, answer: "ADULT FILM." },
  { id: 71, title: "A Quiet Place", isAdult: false, answer: "REAL MOVIE. Horror (2018). John Krasinski film." },
  { id: 72, title: "Midnight Affairs", isAdult: true, answer: "ADULT FILM." },
  { id: 73, title: "Whiplash", isAdult: false, answer: "REAL MOVIE. Drama (2014). Miles Teller film." },
  { id: 74, title: "Forbidden Love Stories", isAdult: true, answer: "ADULT FILM." },
  { id: 75, title: "The Revenant", isAdult: false, answer: "REAL MOVIE. Drama (2015). Leonardo DiCaprio film." },
  { id: 76, title: "Secret Nights", isAdult: true, answer: "ADULT FILM." },
  { id: 77, title: "Dunkirk", isAdult: false, answer: "REAL MOVIE. War (2017). Christopher Nolan film." },
  { id: 78, title: "Hidden Temptations", isAdult: true, answer: "ADULT FILM." },
  { id: 79, title: "1917", isAdult: false, answer: "REAL MOVIE. War (2019). Sam Mendes film." },
  { id: 80, title: "Naughty Affairs", isAdult: true, answer: "ADULT FILM." },
  { id: 81, title: "Parasite", isAdult: false, answer: "REAL MOVIE. Thriller (2019). Bong Joon-ho Oscar winner." },
  { id: 82, title: "Private Nights 2", isAdult: true, answer: "ADULT FILM." },
  { id: 83, title: "Everything Everywhere All at Once", isAdult: false, answer: "REAL MOVIE. Comedy (2022). A24 film." },
  { id: 84, title: "The Conjuring", isAdult: false, answer: "REAL MOVIE. Horror (2013). Conjuring universe." },
  { id: 85, title: "Top Gun: Maverick", isAdult: false, answer: "REAL MOVIE. Action (2022). Tom Cruise sequel." },
  { id: 86, title: "Midnight Desires 2", isAdult: true, answer: "ADULT FILM." },
  { id: 87, title: "Oppenheimer", isAdult: false, answer: "REAL MOVIE. Biopic (2023). Christopher Nolan film." },
  { id: 88, title: "Forbidden Secrets", isAdult: true, answer: "ADULT FILM." },
  { id: 89, title: "Barbie", isAdult: false, answer: "REAL MOVIE. Comedy (2023). Greta Gerwig film." },
  { id: 90, title: "Hidden Lovers", isAdult: true, answer: "ADULT FILM." },
  // Column 4 (ids 91-120)
  { id: 91, title: "The Notebook", isAdult: false, answer: "REAL MOVIE. Romance (2004). Ryan Gosling film." },
  { id: 92, title: "Secret Affairs Deluxe", isAdult: true, answer: "ADULT FILM." },
  { id: 93, title: "Saw", isAdult: false, answer: "REAL MOVIE. Horror (2004). Saw franchise." },
  { id: 94, title: "Private Temptations", isAdult: true, answer: "ADULT FILM." },
  { id: 95, title: "Get Out", isAdult: false, answer: "REAL MOVIE. Horror (2017). Jordan Peele film." },
  { id: 96, title: "Naughty Nights Deluxe", isAdult: true, answer: "ADULT FILM." },
  { id: 97, title: "Black Panther", isAdult: false, answer: "REAL MOVIE. Marvel superhero film (2018)." },
  { id: 98, title: "Forbidden Encounters 3", isAdult: true, answer: "ADULT FILM." },
  { id: 99, title: "Insidious", isAdult: false, answer: "REAL MOVIE. Horror (2011). Conjuring universe." },
  { id: 100, title: "Hidden Desires Deluxe", isAdult: true, answer: "ADULT FILM." },
  { id: 101, title: "The Notebook", isAdult: false, answer: "REAL MOVIE. Romance (2004). Ryan Gosling film." },
  { id: 102, title: "Secret Lovers 2", isAdult: true, answer: "ADULT FILM." },
  { id: 103, title: "The Invisible Man", isAdult: false, answer: "REAL MOVIE. Horror (2020). Elisabeth Moss film." },
  { id: 104, title: "Midnight Affairs Deluxe", isAdult: true, answer: "ADULT FILM." },
  { id: 105, title: "The Exorcist", isAdult: false, answer: "REAL MOVIE. Horror (1973). Classic possession film." },
  { id: 106, title: "Private Fantasies Deluxe", isAdult: true, answer: "ADULT FILM." },
  { id: 107, title: "It", isAdult: false, answer: "REAL MOVIE. Horror (2017). Stephen King adaptation." },
  { id: 108, title: "Naughty Secrets Deluxe", isAdult: true, answer: "ADULT FILM." },
  { id: 109, title: "Saw", isAdult: false, answer: "REAL MOVIE. Horror (2004). Saw franchise." },
  { id: 110, title: "Forbidden Nights Deluxe", isAdult: true, answer: "ADULT FILM." },
  { id: 111, title: "Final Destination", isAdult: false, answer: "REAL MOVIE. Horror (2000). Death cannot be cheated." },
  { id: 112, title: "Hidden Desires Deluxe", isAdult: true, answer: "ADULT FILM." },
  { id: 113, title: "The Nun", isAdult: false, answer: "REAL MOVIE. Horror (2018). Conjuring universe." },
  { id: 114, title: "Secret Temptations 2", isAdult: true, answer: "ADULT FILM." },
  { id: 115, title: "Annabelle", isAdult: false, answer: "REAL MOVIE. Horror (2014). Conjuring universe." },
  { id: 116, title: "Private Fantasies Deluxe", isAdult: true, answer: "ADULT FILM." },
  { id: 117, title: "Smile", isAdult: false, answer: "REAL MOVIE. Horror (2022). Psychological thriller." },
  { id: 118, title: "Midnight Lovers Deluxe", isAdult: true, answer: "ADULT FILM." },
  { id: 119, title: "The Invisible Man", isAdult: false, answer: "REAL MOVIE. Horror (2020). Elisabeth Moss film." },
  { id: 120, title: "Forbidden Affairs Deluxe", isAdult: true, answer: "ADULT FILM." },
];

const { width, height } = Dimensions.get('window');

const getRandomQuestions = (arr: typeof DATA, count: number) => {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
};

export default function MainstreamOrAdultFilmGame() {
  const router = useRouter();
  const [stage, setStage] = useState<"INTRO" | "GAME" | "END">("GAME");
  const [questions, setQuestions] = useState<typeof DATA>([]);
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
    setQuestions(getRandomQuestions(DATA, 15));
  }, []);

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

  const reveal = (correct: boolean) => {
    setRevealed(true);
    setIsCorrect(correct);
    if (correct) setScore((s) => s + 1);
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
    const currentCard = questions[index];
    reveal(currentCard.isAdult === choice);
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
      if (index === questions.length - 1) {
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

  const resetGame = () => {
    const newQuestions = getRandomQuestions(DATA, 15);
    setQuestions(newQuestions);
    setIndex(0);
    setScore(0);
    setTimeLeft(15);
    setRevealed(false);
    setStage("GAME");
  };

  if (stage === "END") {
    const verdict = score <= 5 ? "You have a very innocent mind. 😇" : score <= 10 ? "You enjoy a good 'Dad Joke'. 😉" : "You have spent way too much time on the internet. 💀";
    return (
      <View style={styles.container}>
        <View style={styles.endContainer}>
          <Text style={styles.endTitle}>Mind Purity Score</Text>
          <Text style={styles.scoreText}>{score} <Text style={styles.scoreTotal}>/ {questions.length}</Text></Text>
          <Text style={styles.verdictText}>{verdict}</Text>
          <AnimatedButton title="Play Again" onPress={resetGame} variant="primary" style={styles.playAgainButton} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {questions.length === 0 ? (
        <Text style={{ color: '#fff' }}>Loading...</Text>
      ) : (
        <>
          <Animated.View pointerEvents="none" style={[styles.flashOverlay, { backgroundColor: isCorrect ? '#2ECC71' : '#FF4444', opacity: backgroundFlashAnim }]} />
          <View pointerEvents="none" style={styles.timerBar}>
            <Animated.View style={[styles.timerFill, { width: timerWidthAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: timeLeft < 5 ? '#FF4444' : '#2ECC71' }]} />
          </View>
          <View style={styles.cardContainer}>
            <Animated.View pointerEvents="box-none" style={[styles.card, { transform: [{ translateX: cardAnim }] }]}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardHeaderText}>GENRE CHECK {index + 1}/{questions.length}</Text>
                <Text style={styles.timerText}>⏱️ {timeLeft}s</Text>
              </View>
              <View style={styles.cardContent}>
                <View style={styles.filmIcon}><Text style={styles.filmEmoji}>🎬</Text></View>
                <Text style={styles.titleText}>"{questions[index].title}"</Text>
              </View>
              <View style={styles.cardFooter}>
                {revealed ? (
                  <View style={styles.revealContainer}>
                    <View style={[styles.resultBox, { borderColor: isCorrect ? '#2ECC71' : '#FF4444' }]}>
                      <Text style={[styles.resultText, { color: isCorrect ? '#2ECC71' : '#FF4444' }]}>{isCorrect ? '✅ CORRECT' : '❌ WRONG'}</Text>
                      <Text style={styles.answerText}>{questions[index].answer}</Text>
                    </View>
                    <Text style={styles.continueText}>Tap to continue</Text>
                    <TouchableOpacity style={styles.tapButton} onPress={next} activeOpacity={0.7} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                      <Text style={styles.tapButtonText}>Continue</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.buttonContainer}>
                    <TouchableOpacity style={[styles.answerButton, styles.adultButton]} onPress={() => answer(true)} activeOpacity={0.7} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                      <Text style={styles.answerButtonText}>🔞 ADULT FILM</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.answerButton, styles.realButton]} onPress={() => answer(false)} activeOpacity={0.7} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                      <Text style={styles.answerButtonText}>🎬 REAL MOVIE</Text>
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
  container: { flex: 1, backgroundColor: '#0A0A0F', justifyContent: 'center', alignItems: 'center' },
  introText: { fontSize: 32, fontWeight: '900', color: '#FF4444', textAlign: 'center', paddingHorizontal: 20 },
  endContainer: { backgroundColor: '#16161F', padding: 40, borderRadius: 24, alignItems: 'center', maxWidth: 400, width: '90%' },
  endTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  scoreText: { color: '#FF4444', fontSize: 64, fontWeight: '900', marginBottom: 16 },
  scoreTotal: { color: '#FFFFFF', fontSize: 24, opacity: 0.3 },
  verdictText: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: 32 },
  playAgainButton: { paddingVertical: 16, paddingHorizontal: 32 },
  flashOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 10 },
  timerBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 4, backgroundColor: '#222' },
  timerFill: { height: '100%' },
  cardContainer: { width: '100%', maxWidth: 400, padding: 20, justifyContent: 'center', alignItems: 'center', height: 650 },
  card: { backgroundColor: '#16161F', borderRadius: 24, padding: 24, width: '100%', height: '100%', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8, borderWidth: 1, borderColor: '#FFFFFF10' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#FFFFFF10' },
  cardHeaderText: { color: '#FFFFFF40', fontSize: 12, fontWeight: 'bold', letterSpacing: 2, textTransform: 'uppercase' },
  timerText: { color: '#FF4444', fontSize: 12, fontWeight: 'bold' },
  cardContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  filmIcon: { backgroundColor: '#FFFFFF10', borderRadius: 50, width: 64, height: 64, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  filmEmoji: { fontSize: 32 },
  titleText: { color: '#FFFFFF', fontSize: 36, fontWeight: '900', textAlign: 'center', lineHeight: 44 },
  cardFooter: { minHeight: 200, justifyContent: 'flex-end', zIndex: 1 },
  buttonContainer: { gap: 12, zIndex: 1 },
  answerButton: { paddingVertical: 16, borderRadius: 12, alignItems: 'center', width: '100%', zIndex: 2 },
  adultButton: { backgroundColor: '#FF4444' },
  realButton: { backgroundColor: '#2ECC71' },
  answerButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  revealContainer: { alignItems: 'center', zIndex: 1 },
  resultBox: { backgroundColor: '#FFFFFF10', padding: 20, borderRadius: 12, marginBottom: 16, borderWidth: 2, width: '100%' },
  resultText: { fontSize: 24, fontWeight: '900', marginBottom: 8, textAlign: 'center' },
  answerText: { color: '#FFFFFF', fontSize: 16, textAlign: 'center', lineHeight: 24 },
  continueText: { color: '#FFFFFF30', fontSize: 12, fontWeight: 'bold', textAlign: 'center', marginBottom: 8, textTransform: 'uppercase' },
  tapButton: { backgroundColor: '#FFFFFF10', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8, zIndex: 2 },
  tapButtonText: { color: '#FFFFFF60', fontSize: 14, fontWeight: 'bold' }
});