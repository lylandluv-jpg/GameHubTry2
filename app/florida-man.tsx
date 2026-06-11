// Florida Man Game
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
  { id: 1, statement: `Florida Man arrested for throwing a live alligator through a Wendy’s drive-thru window.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 1, statement: `Florida Man arrested for throwing a live alligator through a Wendy’s drive-thru window`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 31, statement: `Florida Man steals ambulance for joyride`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 61, statement: `Florida Man tries to adopt wild alligator`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 91, statement: `Florida Man drives scooter into store accidentally`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 2, statement: `Florida Man tries to use a "Get Out of Jail Free" card from Monopoly during a real arrest.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 2, statement: `Florida Man tries to use a "Get Out of Jail Free" card from Monopoly during a real arrest`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 32, statement: `Florida Man arrested for licking doorbells`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 62, statement: `Florida Man arrested for stealing flamingo lawn decor`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 92, statement: `Florida Man caught stealing garden gnomes`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 3, statement: `Florida Man trains a squirrel to attack his neighbors by feeding it "aggressive" nuts.`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 3, statement: `Florida Man tries to pay for McDonald's with a live turtle`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 33, statement: `Florida Man calls cops on himself for stealing`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 63, statement: `Florida Man sets couch on fire in parking lot`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 93, statement: `Florida Man claims raccoon is his emotional support animal`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 4, statement: `Florida Man arrested for calling 911 after his local Taco Bell ran out of mild sauce.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 4, statement: `Florida Man breaks into jail to hang out with friends already inside`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 34, statement: `Florida Man fights over missing chicken nugget`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 64, statement: `Florida Man claims aliens told him to steal car`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 94, statement: `Florida Man fights over last slice of pizza`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 5, statement: `Florida Man claims the 20 bags of cocaine found in his car were "blown in by a gust of wind."`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 5, statement: `Florida Man calls 911 because his cat “refused to respect him”`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 35, statement: `Florida Man arrested for barking at police dog`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 65, statement: `Florida Man rides horse into convenience store`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 95, statement: `Florida Man tries to rob store dressed as clown`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 6, statement: `Florida Man attempts to cross the Atlantic Ocean in a giant homemade hamster wheel.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 6, statement: `Florida Man steals a police car, then pulls over another driver`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 36, statement: `Florida Man breaks into house to avoid ex`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 66, statement: `Florida Man throws snake into restaurant`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 96, statement: `Florida Man sets lawn on fire to kill bugs`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 7, statement: `Florida Man arrested for trying to pay for his McDonald’s order with a bag of marijuana.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 7, statement: `Florida Man claims he was “time traveling” to explain speeding`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 37, statement: `Florida Man caught driving with pet raccoon in shirt`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 67, statement: `Florida Man fights over remote control`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 97, statement: `Florida Man arrested after throwing chair at DJ`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 8, statement: `Florida Man uses a chainsaw to cut his neighbor's house in half over a property line dispute.`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 8, statement: `Florida Man sets house on fire trying to kill a spider`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 38, statement: `Florida Man throws chair at TV during sports loss`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 68, statement: `Florida Man tries to rob store with spoon`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 98, statement: `Florida Man steals beer, returns to complain it's warm`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 9, statement: `Florida Man arrested for riding a manatee like a surfboard in a local canal.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 9, statement: `Florida Man attacks ATM for “giving him attitude”`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 39, statement: `Florida Man arrested after sword fight with neighbor`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 69, statement: `Florida Man caught juggling knives in traffic`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 99, statement: `Florida Man caught running naked through neighborhood`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 10, statement: `Florida Man breaks into a house, cleans the entire kitchen, and leaves without stealing anything.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 10, statement: `Florida Man caught riding a manatee like a jet ski`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 40, statement: `Florida Man tries to rob bank wearing underwear on head`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 70, statement: `Florida Man sets fireworks off in elevator`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 100, statement: `Florida Man uses fake badge to get free food`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 11, statement: `Florida Man tries to rob a bank using a banana as a concealed weapon.`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 11, statement: `Florida Man robs store using a banana as a weapon`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 41, statement: `Florida Man claims to be vampire to avoid arrest`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 71, statement: `Florida Man arrested for pretending to be cop`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 101, statement: `Florida Man throws shoe at moving car`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 12, statement: `Florida Man arrested for hitting his father in the face with a pepperoni pizza during an argument.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 12, statement: `Florida Man hides from police inside a giant stuffed teddy bear`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 42, statement: `Florida Man steals pool float as getaway vehicle`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 72, statement: `Florida Man hides in washing machine`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 102, statement: `Florida Man rides shopping cart downhill into traffic`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 13, statement: `Florida Man calls police to report his own weed was stolen, then gets arrested.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 13, statement: `Florida Man arrested after practicing karate on swans in a park`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 43, statement: `Florida Man starts fight over karaoke song`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 73, statement: `Florida Man breaks into pool to swim with dolphins`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 103, statement: `Florida Man arrested for screaming at clouds`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 14, statement: `Florida Man arrested for practicing "karate" on a swan in a public park.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 14, statement: `Florida Man breaks into restaurant to cook himself dinner`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 44, statement: `Florida Man caught riding stolen golf cart on highway`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 74, statement: `Florida Man uses leaf blower to chase neighbor`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 104, statement: `Florida Man tries to pet wild shark`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 15, statement: `Florida Man attempts to "baptize" a stray cat in a public fountain, resulting in a 3-hour standoff.`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 15, statement: `Florida Man throws pizza slice at police officer during arrest`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 45, statement: `Florida Man attacks mailbox with machete`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 75, statement: `Florida Man caught stealing road sign for decoration`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 105, statement: `Florida Man breaks into house to use WiFi`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 16, statement: `Florida Man arrested for driving a motorized lawnmower on the highway while drinking a Mai Tai.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 16, statement: `Florida Man uses flamethrower to clear snow in Florida`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 46, statement: `Florida Man breaks into zoo to hug tiger`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 76, statement: `Florida Man calls police over stolen pizza slice`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 106, statement: `Florida Man steals lawn flamingos for collection`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 17, statement: `Florida Man claims he was "trying to even out his tan" while naked on top of a moving semi-truck.`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 17, statement: `Florida Man tries to marry his pet iguana`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 47, statement: `Florida Man arrested for throwing hot coffee at cashier`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 77, statement: `Florida Man arrested for wrestling with garbage can`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 107, statement: `Florida Man caught throwing noodles at strangers`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 18, statement: `Florida Man arrested for trying to buy a $1.5 million Ferrari with a stolen EBT card.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 18, statement: `Florida Man climbs onto moving airplane wing to take selfie`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 48, statement: `Florida Man claims dog ate his drugs`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 78, statement: `Florida Man drives boat on road`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 108, statement: `Florida Man drives car through car wash repeatedly for fun`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 19, statement: `Florida Man steals a police car and uses the loudspeaker to order a pizza.`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 19, statement: `Florida Man arrested for “aggressively dancing” in traffic`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 49, statement: `Florida Man tries to ride dolphin`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 79, statement: `Florida Man tries to cook eggs on sidewalk`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 109, statement: `Florida Man tries to jump over moving car`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 20, statement: `Florida Man arrested for throwing a toilet through his ex-girlfriend's front window.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 20, statement: `Florida Man disguises himself as a bush to avoid arrest`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 50, statement: `Florida Man hides drugs inside sandwich`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 80, statement: `Florida Man throws sandwich at judge`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 110, statement: `Florida Man arrested for singing loudly at 3 AM`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 21, statement: `Florida Man tries to "walk on water" to Bermuda in a giant inflatable bubble.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 21, statement: `Florida Man launches fireworks from inside his car`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 51, statement: `Florida Man drives car into ocean intentionally`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 81, statement: `Florida Man steals kayak for escape`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 111, statement: `Florida Man uses hoverboard on highway`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 22, statement: `Florida Man claims his dog was driving the car when he was pulled over for speeding.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 22, statement: `Florida Man breaks into zoo to “free the animals,” befriends a raccoon instead`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 52, statement: `Florida Man sets trampoline on fire for fun`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 82, statement: `Florida Man claims to be invisible ninja`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 112, statement: `Florida Man breaks into theater to watch movie free`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 23, statement: `Florida Man arrested for trying to "cook" a steak on the engine of a stolen school bus.`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 23, statement: `Florida Man drives lawn mower to bank robbery getaway`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 53, statement: `Florida Man tries to steal ATM using bicycle`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 83, statement: `Florida Man fights over parking spot with sword`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 113, statement: `Florida Man throws coconut at police car`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 24, statement: `Florida Man enters a store with a live snake around his neck and uses it to threaten the cashier.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 24, statement: `Florida Man caught fishing in a public fountain with spaghetti as bait`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 54, statement: `Florida Man arrested for yelling at seagulls`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 84, statement: `Florida Man caught wearing traffic cone as hat`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 114, statement: `Florida Man caught eating food without paying in store`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 25, statement: `Florida Man arrested for throwing a cookie at a police officer and shouting "Eat it!"`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 25, statement: `Florida Man claims he’s invisible after drinking too much`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 55, statement: `Florida Man runs from police with inflatable unicorn`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 85, statement: `Florida Man uses shopping cart as race car`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 115, statement: `Florida Man claims dog is licensed driver`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 26, statement: `Florida Man steals an ambulance to drive home because he didn't want to pay for an Uber.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 26, statement: `Florida Man fills swimming pool with beer for a party`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 56, statement: `Florida Man breaks into car to steal snacks`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 86, statement: `Florida Man tries to open bank with crowbar at noon`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 116, statement: `Florida Man steals stop sign for bedroom decor`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 27, statement: `Florida Man arrested for practicing "ghost hunting" in a graveyard with a vacuum cleaner.`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 27, statement: `Florida Man uses stolen forklift to move neighbor’s house`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 57, statement: `Florida Man uses frying pan as weapon`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 87, statement: `Florida Man chases ice cream truck angrily`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 117, statement: `Florida Man uses umbrella as weapon`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 28, statement: `Florida Man attempts to rob a store wearing a transparent plastic bag as a mask.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 28, statement: `Florida Man chases people with a live crab yelling “it’s my lawyer!”`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 58, statement: `Florida Man caught dancing naked on roof`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 88, statement: `Florida Man arrested for throwing eggs at neighbor`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 118, statement: `Florida Man arrested for jumping into crocodile enclosure`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 29, statement: `Florida Man arrested for attacking a coworker with a "deadly" frozen fish.`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 29, statement: `Florida Man arrested after attempting to surf on a mattress in traffic`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 59, statement: `Florida Man throws beer at passing helicopter`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 89, statement: `Florida Man tries to steal helicopter`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 119, statement: `Florida Man tries to surf during hurricane`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 30, statement: `Florida Man claims he is "The Hulk" and attempts to flip a parked police cruiser.`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 30, statement: `Florida Man tries to trade a crocodile for beer at a gas station`, isFact: false, fact: "FICTION. This really happened in Florida!" },
  { id: 60, statement: `Florida Man fights statue thinking it's real person`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 90, statement: `Florida Man breaks into gym to nap`, isFact: true, fact: "FACT. This really happened in Florida!" },
  { id: 120, statement: `Florida Man calls police because sun is “too hot”`, isFact: false, fact: "FICTION. This really happened in Florida!" },
];

const { width, height } = Dimensions.get('window');

export default function FloridaManGame() {
  const router = useRouter();
  const [stage, setStage] = useState("INTRO"); // INTRO, GAME, END
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [timeLeft, setTimeLeft] = useState(15);

  // Animations
  const introAnim = useRef(new Animated.Value(0)).current;
  const timerWidthAnim = useRef(new Animated.Value(1)).current;
  const backgroundFlashAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;

  /* ---------- INTRO ---------- */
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

  // Timer bar animation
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
        toValue: 0.15,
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

  const handleAnswer = (choice: boolean) => {
    if (revealed) return;
    const currentCard = DATA[index];
    reveal(currentCard.isFact === choice);
  };

  const nextCard = () => {
    // Swipe animation
    Animated.timing(cardAnim, {
      toValue: -width,
      duration: 300,
      useNativeDriver: true
    }).start(() => {
      // Reset state
      setRevealed(false);
      setIsCorrect(null);
      setTimeLeft(15);

      if (index === DATA.length - 1) {
        setStage("END");
      } else {
        setIndex((i) => i + 1);
      }

      // Smoothly animate card back to position
      Animated.spring(cardAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 7
      }).start();
    });
  };

  /* ---------- RENDER ---------- */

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
          Let's see how much you know about Florida...
        </Animated.Text>
      </View>
    );
  }

  if (stage === "END") {
    const endMessage =
      score <= 5
        ? "You are a tourist."
        : score <= 10
        ? "You have visited Orlando once."
        : "You are a true Florida native.";

    return (
      <View style={styles.container}>
        <View style={styles.endContainer}>
          <Text style={styles.endTitle}>Final Score</Text>
          <Text style={styles.scoreText}>{score} <Text style={styles.scoreTotal}>/ {DATA.length}</Text></Text>
          <Text style={styles.verdictText}>{endMessage}</Text>

          <AnimatedButton
            title="Try Again"
            onPress={() => {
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
      {/* BACKGROUND FLASH */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.flashOverlay,
          {
            backgroundColor: isCorrect ? '#2ECC71' : '#FF4444',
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
              backgroundColor: timeLeft < 5 ? '#FF4444' : '#2ECC71'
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
            <Text style={styles.cardHeaderText}>CARD {index + 1}/{DATA.length}</Text>
            <Text style={styles.timerText}>⏱️ {timeLeft}s</Text>
          </View>

          {/* Content */}
          <View style={styles.cardContent}>
            <View style={styles.alertIcon}>
              <Text style={styles.alertEmoji}>⚠️</Text>
            </View>
            <Text style={styles.questionLabel}>FLORIDA MAN OR FICTION?</Text>
            <Text style={styles.statementText}>"{DATA[index].statement}"</Text>
          </View>

          {/* Footer / Interaction */}
          <View style={styles.cardFooter}>
            {revealed ? (
              <View style={styles.revealContainer}>
                <View style={[
                  styles.resultBox,
                  { borderColor: isCorrect ? '#2ECC71' : '#FF4444' }
                ]}>
                  <Text style={[
                    styles.resultText,
                    { color: isCorrect ? '#2ECC71' : '#FF4444' }
                  ]}>
                    {isCorrect ? '✅ CORRECT!' : '❌ WRONG!'}
                  </Text>
                  <Text style={styles.factText}>{DATA[index].fact}</Text>
                </View>

                <Text style={styles.continueText}>Swipe or tap to continue</Text>

                <TouchableOpacity
                  style={styles.tapButton}
                  onPress={nextCard}
                  activeOpacity={0.7}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={styles.tapButtonText}>Continue</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[styles.answerButton, styles.factButton]}
                  onPress={() => handleAnswer(true)}
                  activeOpacity={0.7}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={styles.answerButtonText}>🐊 FACT (Florida Man)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.answerButton, styles.fictionButton]}
                  onPress={() => handleAnswer(false)}
                  activeOpacity={0.7}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={styles.answerButtonText}>📚 FICTION</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    justifyContent: 'center',
    alignItems: 'center'
  },
  introText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#2ECC71',
    textAlign: 'center',
    paddingHorizontal: 20
  },
  endContainer: {
    backgroundColor: '#1E1E1E',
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
    color: '#FFFFFF',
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
    color: '#2ECC71',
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
    backgroundColor: '#333'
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
    backgroundColor: '#1E1E1E',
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
    color: '#FFFFFF30',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 2,
    textTransform: 'uppercase'
  },
  timerText: {
    color: '#FFFFFF50',
    fontSize: 12,
    fontWeight: 'bold'
  },
  cardContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  alertIcon: {
    backgroundColor: '#FFFFFF10',
    borderRadius: 50,
    width: 64,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16
  },
  alertEmoji: {
    fontSize: 32
  },
  questionLabel: {
    color: '#2ECC71',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 16,
    textTransform: 'uppercase'
  },
  statementText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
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
  factButton: {
    backgroundColor: '#2ECC71'
  },
  fictionButton: {
    backgroundColor: '#333',
    borderWidth: 1,
    borderColor: '#FFFFFF10'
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
  factText: {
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
  }
});