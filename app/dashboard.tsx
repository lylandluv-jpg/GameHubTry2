// Dashboard screen with game list and categories
// Based on specs/core/GameHubMaster.sdd.md Section 5.1

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  ActivityIndicator,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList, GameSpec, GameId } from '../src/types';
import { theme, gameColors } from '../src/systems/ThemeSystem';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { Multiplayer } from '../src/multiplayer';
import { useLanguage } from '../src/systems/LanguageContext';
import { useUserProfile } from '../src/systems/UserProfileContext';
import { useFavorites } from '../src/systems/FavoritesContext';
import { gameCardImages } from '../src/systems/gameCardImages';

// Short descriptions and optional badges for dashboard game cards.
// Copy comes from pdf/GameHub1.pdf where that game has a write-up.
const gameCardMeta: Record<string, { shortDescription: string; badge?: 'New!' | 'Updated!' }> = {
  truth_or_dare: { shortDescription: 'Ruin your reputation with a secret, or ruin your dignity in front of everyone.', badge: 'New!' },
  never_have_i_ever: { shortDescription: 'Confess your worst decisions one sip at a time, then judge everyone else\'s.' },
  would_you_rather: { shortDescription: 'Pick between two terrible choices and immediately question your friends\' sanity.' },
  fuck_marry_kill: { shortDescription: 'One night, forever, or eliminate. Science has never been less scientific.' },
  fun_trivia: { shortDescription: 'Head-to-head questions that refuse to be educational on purpose.' },
  kings_cup: { shortDescription: 'A deck of cards invents the rules, and the last King inherits a cup of regrets.' },
  through_the_green_glass_door: { shortDescription: 'Something can come through the door. You may not. The rule is rude and invisible.', badge: 'Updated!' },
  trivia: { shortDescription: 'Sixty seconds, three lives, ten questions, and a scoreboard with no mercy.' },
  spin_the_wheel: { shortDescription: 'Spin once and the night becomes Truth, Dare, or whatever chaos the wheel felt like.' },
  charades: { shortDescription: 'Your body becomes a movie trailer. Your team becomes deeply disappointed.' },
  most_likely_to: { shortDescription: 'Democracy, but the only thing on the ballot is your friend\'s worst future.' },
  do_or_drink: { shortDescription: 'Sixty seconds to do the thing, or admit defeat with a sip and a shrug.' },
  paranoia: { shortDescription: 'A secret question, a secret target, and the option to drink if you would rather not know.' },
  spin_the_bottle: { shortDescription: 'The bottle picks a performer and a receiver. Chemistry is optional. Eye contact is not.' },
  guess_the_emoji: { shortDescription: 'A pile of emojis is pretending to be a movie, a song, or a cry for help.' },
  blabble: { shortDescription: 'Unscramble the phrase and yell the real one before your friends invent a worse one.' },
  thumbs_up_thumbs_down: { shortDescription: 'It is not what you like. It is whether you can read the room before the room reads you.' },
  impostor: { shortDescription: 'Everyone knows the secret word except the liar, who is sweating in lowercase.' },
  word_wizards: { shortDescription: 'Explain it, act it, draw it, hum it. Sixty seconds to look like a genius or a mime in distress.', badge: 'New!' },
  matching_tiles: { shortDescription: 'Flip two tiles, unlock a challenge, and pretend this was a strategy game.', badge: 'New!' },
  rapid_fire_challenge: { shortDescription: 'Name three things in five seconds. The group decides if you made it or if you just panicked in alphabetical order.', badge: 'New!' },
  uncensored_couples: { shortDescription: 'Predict your partner, then find out you have been dating a stranger with good lighting.', badge: 'New!' },
  anonymous_roast_battle: { shortDescription: 'Secret insults, names off, then a vote for the sharpest little crime.', badge: 'New!' },
  hot_takes: { shortDescription: 'Drop an unhinged opinion and watch the room split into rival cults.', badge: 'New!' },
  werewolf: { shortDescription: 'Secret roles, a night phase, and a village vote that ruins at least one friendship temporarily.', badge: 'New!' },
  most_likely_to_drink: { shortDescription: 'A situation appears. The room points. That person meets their beverage.', badge: 'New!' },
  seven_second_tension: { shortDescription: 'Seven seconds of eye contact, a whisper, or a straight face. The room is the judge, and it is not merciful.', badge: 'New!' },
  secret_pick: { shortDescription: 'Everyone secretly taps a name. Mutual picks get the spotlight. Everyone else gets plausible deniability.', badge: 'New!' },
  spicy_scattergories: { shortDescription: 'A letter and a category you should not say at dinner. Unique answers score. Twins drink.', badge: 'New!' },
  rank_the_room: { shortDescription: 'Secretly sort your friends from "best flirt" to "please stop texting." Then the app leaks the verdict.', badge: 'New!' },
  flirt_or_fault: { shortDescription: 'Deliver the bold line out loud, or take the sip and keep your dignity in a drawer.', badge: 'New!' },
  confessional_count: { shortDescription: 'A spicy yes or no, private taps, and the room only learns the number. The names stay dangerous.', badge: 'New!' },
  two_truths_after_dark: { shortDescription: 'Two real dating disasters and one fake. Guess wrong and you drink. Guess right and the storyteller drinks anyway.', badge: 'New!' },
  chain_reaction: { shortDescription: 'Hear a word, say a related one in three seconds. Repeat it and the chain files for divorce.', badge: 'New!' },
  ride_the_bus: { shortDescription: 'Red or black, higher or lower, inside or outside, then the suit. A short card ride with a long tab.', badge: 'New!' },
  first_to_five: { shortDescription: 'A topic hits. First person to blurt five real answers wins. Thinking is a trap.', badge: 'New!' },
  know_me: { shortDescription: 'Friends or partners predict your answers and discover the résumé was incomplete.', badge: 'New!' },
  just_one: { shortDescription: 'One-word clues. If two of you think alike, both clues vanish and the guesser is abandoned.', badge: 'New!' },
  finish_the_story: { shortDescription: 'One sentence each. At the end the app reads back a story nobody meant to write.', badge: 'New!' },
  twenty_questions: { shortDescription: 'Yes or no, a shared timer, and the slow realization you asked about the wrong celebrity.', badge: 'New!' },
  punchlines: { shortDescription: 'Everyone writes a joke. Names come off. Then you vote for a stranger who is definitely your friend.', badge: 'New!' },
  red_flag: { shortDescription: 'Two dates, one hidden dealbreaker each, and a room full of people who think they would have left sooner.', badge: 'New!' },
  caption_this: { shortDescription: 'An emoji scene or a photo needs a caption. The room votes for the least responsible one.', badge: 'New!' },
  love_language_showdown: { shortDescription: 'Short scenarios. You both pick what you would want, then compare notes and vibes.', badge: 'New!' },
  what_if: { shortDescription: 'A hypothetical shows up and everyone discovers they would survive the apocalypse differently.' },
  this_or_that: { shortDescription: 'Two options. Zero nuance. Instant personality test you did not consent to.' },
  sticky_situation: { shortDescription: 'A nightmare scenario drops, and the prize goes to whoever talks their way out of it.' },
  pig: { shortDescription: 'Roll the die, get greedy, and learn why pigs do not run casinos.' },
  dice_of_love: { shortDescription: 'Roll an action and a body part. Consent is the only rule the dice respect.' },
  kiss_game: { shortDescription: 'The wheel picks a kissing game. Boundaries stay. Awkwardness does not.' },
  the_password_is: { shortDescription: 'One word to get your teammate there before the other team steals it.' },
  challenge_champion: { shortDescription: 'One judge, one ridiculous task, and a point for whoever commits the hardest.' },
  read_my_lips: { shortDescription: 'Mouth the sentence in silence. Everyone else guesses a completely different sentence.' },
  true_false_trivia: { shortDescription: 'A statement shows up. You guess if reality is joking.' },
  rapid_fire: { shortDescription: 'Read it out loud. First correct shout gets the point. Volume counts as strategy.' },
  florida_man: { shortDescription: 'Did a Florida Man actually do that, or did the internet get ambitious?' },
  info_vs_infox: { shortDescription: 'True info or confident nonsense. You have fifteen seconds to pick a side.' },
  startup_or_scam: { shortDescription: 'A business idea appears. Decide if it raised funding or should raise alarms.' },
  mainstream_or_adult_film: { shortDescription: 'Is that a real movie title or a parody that should not be said near parents?' }
};

function getGameDescription(game: GameSpec): string {
  return gameCardMeta[game.id]?.shortDescription ?? (game.rules[0] || 'Party game for your group.');
}
function getGameBadge(game: GameSpec): 'New!' | 'Updated!' | undefined {
  return gameCardMeta[game.id]?.badge;
}

type ShelfId = 'start_here' | 'after_dark' | 'drinking' | 'guess' | 'trivia' | 'couples';
type PlayerFilter = 'any' | '2' | '4' | '6';

const SHELVES: { id: ShelfId; label: string }[] = [
  { id: 'start_here', label: 'Start here' },
  { id: 'after_dark', label: 'After dark' },
  { id: 'drinking', label: 'Drinking' },
  { id: 'guess', label: 'Guess and words' },
  { id: 'trivia', label: 'Trivia' },
  { id: 'couples', label: 'Couples' }
];

const gameShelves: Record<string, ShelfId[]> = {
  truth_or_dare: ['start_here', 'drinking', 'after_dark'],
  never_have_i_ever: ['start_here', 'drinking'],
  would_you_rather: ['start_here', 'couples'],
  kings_cup: ['start_here', 'drinking'],
  impostor: ['start_here', 'guess'],
  charades: ['start_here', 'guess'],
  most_likely_to: ['start_here'],
  hot_takes: ['start_here', 'after_dark'],
  what_if: ['start_here'],
  this_or_that: ['start_here'],
  thumbs_up_thumbs_down: ['start_here'],
  sticky_situation: ['start_here'],
  pig: ['start_here'],
  seven_second_tension: ['after_dark', 'couples'],
  secret_pick: ['after_dark', 'couples'],
  spicy_scattergories: ['after_dark'],
  rank_the_room: ['after_dark'],
  flirt_or_fault: ['after_dark', 'couples'],
  confessional_count: ['after_dark'],
  two_truths_after_dark: ['after_dark'],
  uncensored_couples: ['after_dark', 'couples'],
  matching_tiles: ['after_dark', 'couples'],
  anonymous_roast_battle: ['after_dark'],
  fuck_marry_kill: ['after_dark'],
  red_flag: ['after_dark', 'couples'],
  rapid_fire_challenge: ['after_dark', 'guess'],
  dice_of_love: ['after_dark', 'couples'],
  kiss_game: ['after_dark', 'couples'],
  spin_the_bottle: ['after_dark', 'drinking', 'couples'],
  mainstream_or_adult_film: ['after_dark', 'trivia'],
  paranoia: ['after_dark', 'drinking'],
  do_or_drink: ['drinking'],
  truth_or_drink: ['drinking'],
  ride_the_bus: ['drinking'],
  most_likely_to_drink: ['drinking'],
  spin_the_wheel: ['drinking'],
  word_wizards: ['guess'],
  just_one: ['guess'],
  werewolf: ['guess'],
  blabble: ['guess'],
  the_password_is: ['guess'],
  twenty_questions: ['guess'],
  finish_the_story: ['guess'],
  read_my_lips: ['guess'],
  first_to_five: ['guess'],
  chain_reaction: ['guess'],
  caption_this: ['guess'],
  punchlines: ['guess'],
  guess_the_emoji: ['guess', 'trivia'],
  challenge_champion: ['guess'],
  through_the_green_glass_door: ['guess'],
  trivia: ['trivia'],
  fun_trivia: ['trivia'],
  true_false_trivia: ['trivia'],
  rapid_fire: ['trivia'],
  florida_man: ['trivia'],
  info_vs_infox: ['trivia'],
  startup_or_scam: ['trivia'],
  love_language_showdown: ['couples'],
  know_me: ['couples']
};

type GameGroup = { id: string; title: string; gameIds: string[] };

const SUBCATEGORIES: Record<ShelfId, GameGroup[]> = {
  start_here: [
    {
      id: 'start-picks',
      title: 'First picks',
      gameIds: ['truth_or_dare', 'never_have_i_ever', 'would_you_rather', 'kings_cup', 'most_likely_to', 'hot_takes']
    },
    {
      id: 'start-votes',
      title: 'Quick votes',
      gameIds: ['what_if', 'this_or_that', 'thumbs_up_thumbs_down', 'sticky_situation']
    },
    {
      id: 'start-act',
      title: 'Act and bluff',
      gameIds: ['charades', 'impostor', 'pig']
    }
  ],
  after_dark: [
    {
      id: 'dark-private',
      title: 'Private picks',
      gameIds: ['secret_pick', 'confessional_count', 'rank_the_room', 'two_truths_after_dark', 'seven_second_tension', 'paranoia']
    },
    {
      id: 'dark-perform',
      title: 'Perform it',
      gameIds: ['flirt_or_fault', 'matching_tiles', 'rapid_fire_challenge', 'spicy_scattergories', 'dice_of_love', 'kiss_game']
    },
    {
      id: 'dark-opinions',
      title: 'Spicy opinions',
      gameIds: ['hot_takes', 'anonymous_roast_battle', 'fuck_marry_kill', 'red_flag', 'truth_or_dare', 'spin_the_bottle']
    },
    {
      id: 'dark-heat',
      title: 'Couples heat',
      gameIds: ['uncensored_couples', 'mainstream_or_adult_film']
    }
  ],
  drinking: [
    {
      id: 'drink-cards',
      title: 'Cards and cups',
      gameIds: ['kings_cup', 'ride_the_bus', 'spin_the_wheel', 'do_or_drink']
    },
    {
      id: 'drink-truth',
      title: 'Tell the truth',
      gameIds: ['truth_or_dare', 'truth_or_drink', 'never_have_i_ever', 'paranoia']
    },
    {
      id: 'drink-point',
      title: 'Point and spin',
      gameIds: ['most_likely_to_drink', 'spin_the_bottle']
    }
  ],
  guess: [
    {
      id: 'guess-act',
      title: 'Act it out',
      gameIds: ['charades', 'word_wizards', 'challenge_champion', 'read_my_lips']
    },
    {
      id: 'guess-clue',
      title: 'One clue',
      gameIds: ['just_one', 'the_password_is', 'impostor', 'werewolf', 'twenty_questions', 'through_the_green_glass_door']
    },
    {
      id: 'guess-fast',
      title: 'Fast lists',
      gameIds: ['first_to_five', 'chain_reaction', 'rapid_fire_challenge', 'blabble']
    },
    {
      id: 'guess-write',
      title: 'Write a line',
      gameIds: ['finish_the_story', 'caption_this', 'punchlines', 'guess_the_emoji']
    }
  ],
  trivia: [
    {
      id: 'trivia-quiz',
      title: 'Quiz night',
      gameIds: ['trivia', 'fun_trivia', 'true_false_trivia', 'rapid_fire']
    },
    {
      id: 'trivia-fact',
      title: 'Fact or fiction',
      gameIds: ['florida_man', 'info_vs_infox', 'startup_or_scam', 'mainstream_or_adult_film', 'guess_the_emoji']
    }
  ],
  couples: [
    {
      id: 'couples-know',
      title: 'Know each other',
      gameIds: ['know_me', 'love_language_showdown', 'uncensored_couples', 'would_you_rather', 'red_flag', 'secret_pick']
    },
    {
      id: 'couples-flirt',
      title: 'Flirt',
      gameIds: ['seven_second_tension', 'flirt_or_fault', 'matching_tiles', 'dice_of_love', 'kiss_game', 'spin_the_bottle']
    }
  ]
};

const PLAYER_OPTIONS: { id: PlayerFilter; label: string }[] = [
  { id: 'any', label: 'Any size' },
  { id: '2', label: '2 players' },
  { id: '4', label: 'Up to 4' },
  { id: '6', label: 'Up to 6' }
];

function shelvesFor(gameId: string): ShelfId[] {
  return gameShelves[gameId] ?? ['start_here'];
}

function matchesPlayers(game: GameSpec, filter: PlayerFilter): boolean {
  if (filter === 'any') {
    return true;
  }
  return game.setupConstraints.minPlayers <= Number(filter);
}

function cardBackground(hex: string): string {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map(char => char + char).join('') : raw;
  const value = Number.parseInt(full, 16);
  if (Number.isNaN(value)) {
    return '#14657A';
  }
  let red = (value >> 16) & 255;
  let green = (value >> 8) & 255;
  let blue = value & 255;
  const luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  const scale = luminance > 0.62 ? 0.42 : luminance > 0.5 ? 0.72 : 1;
  red = Math.round(red * scale);
  green = Math.round(green * scale);
  blue = Math.round(blue * scale);
  const byte = (channel: number) => channel.toString(16).padStart(2, '0');
  return `#${byte(red)}${byte(green)}${byte(blue)}`;
}

// Game specifications
const games: GameSpec[] = [
  {
    id: 'seven_second_tension',
    name: 'Seven-Second Tension',
    category: 'Party',
    modes: [
      { id: 'after_dark', name: 'After Dark', accentColor: '#E11D48', warning: 'Adults only' }
    ],
    rules: [
      'Two players get one tiny challenge. Eye contact, a whisper, a straight face.',
      'The phone counts seven seconds. The pair plays it in front of the room.',
      'Everyone else votes pass or fail. A tie is a fail.',
      'Pass gives both players a point. Fail means both take a sip.',
      'No full dare deck. If it breaks, the room already knows.'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 12,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 6 }
  },
  {
    id: 'secret_pick',
    name: 'Secret Pick',
    category: 'Party',
    modes: [
      { id: 'after_dark', name: 'After Dark', accentColor: '#7C3AED', warning: 'Adults only' }
    ],
    rules: [
      'A prompt appears, like who you would disappear with for an hour.',
      'Pass the phone. Each player secretly taps one other name.',
      'Mutual picks get a spotlight and a point each.',
      'Everyone else stays hidden.',
      'A player can take a sip to peek at one hidden pick. Then move on.'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 10,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 6 }
  },
  {
    id: 'spicy_scattergories',
    name: 'Spicy Scattergories',
    category: 'Party',
    modes: [
      { id: 'after_dark', name: 'After Dark', accentColor: '#EA580C', warning: 'Adults only' }
    ],
    rules: [
      'A letter and a category hit the screen. You get twenty seconds.',
      'Pass the phone and type one answer that starts with that letter.',
      'Unique answers score a point.',
      'Matching answers drink. So do blanks and answers on the wrong letter.',
      'Faster than a long list game, and the categories stay messy.'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: 10,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 6 }
  },
  {
    id: 'rank_the_room',
    name: 'Rank the Room',
    category: 'Party',
    modes: [
      { id: 'after_dark', name: 'After Dark', accentColor: '#BE185D', warning: 'Adults only' }
    ],
    rules: [
      'A prompt hits the screen. Best flirt. Worst text-back. Most unhinged ex energy.',
      'Pass the phone. Each player secretly orders everyone else, best fit at the top.',
      'Nobody debates out loud yet. Lock the order one tap at a time.',
      'When everyone is done, the app shows where the room agrees and where it splits.',
      'No scores. Just the judgment map, then the next prompt.'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 8,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 6 }
  },
  {
    id: 'flirt_or_fault',
    name: 'Flirt or Fault',
    category: 'Party',
    modes: [
      { id: 'after_dark', name: 'After Dark', accentColor: '#DB2777', warning: 'Adults only' }
    ],
    rules: [
      'A bold or cringe line appears. One player is up.',
      'Deliver it to someone you pick, or take the sip on the card.',
      'No forced kiss. No spin. Just performance or penalty.',
      'The performer rotates each round.',
      'Opting out is always on the table.'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: 10,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 8 }
  },
  {
    id: 'confessional_count',
    name: 'Confessional Count',
    category: 'Party',
    modes: [
      { id: 'after_dark', name: 'After Dark', accentColor: '#881337', warning: 'Adults only' }
    ],
    rules: [
      'A spicy yes or no appears. Everyone else looks away.',
      'Pass the phone. Each player locks yes or no in private.',
      'The app shows only the count, like 4 of you said yes.',
      'Keep it secret and move on, or someone drinks to reveal names.',
      'Reveals are optional. The tally is the point.'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 10,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 8 }
  },
  {
    id: 'two_truths_after_dark',
    name: 'Two Truths, One Lie: After Dark',
    category: 'Party',
    modes: [
      { id: 'after_dark', name: 'After Dark', accentColor: '#6D28D9', warning: 'Adults only' }
    ],
    rules: [
      'One player is the storyteller. They lock in two truths and one lie about dating, crushes, or awkward nights.',
      'The room hears all three statements. No clues yet.',
      'Pass the phone. Everyone else privately picks the lie.',
      'Wrong guesses drink. If anyone catches the lie, the storyteller drinks too.',
      'The storyteller rotates each round.'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 10,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 5 }
  },
  {
    id: 'chain_reaction',
    name: 'Chain Reaction',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#6D28D9' }
    ],
    rules: [
      'A starter word hits the screen. Ocean, thunder, school.',
      'Players go in order. The named player has three seconds to say a word that connects.',
      'Lock it in before the clock hits zero. The phone stays in the middle of the room.',
      'A word already in the chain is a repeat. Letting the clock run out is a stall.',
      'The first repeat or stall loses the round. Everyone else scores a point.',
      'The highest score after the last starter word wins.'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: 10,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 6 }
  },
  {
    id: 'ride_the_bus',
    name: 'Ride the Bus',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#CA8A04' }
    ],
    rules: [
      'Four cards, one call each. A card stays face down until you call it.',
      'First card: red or black.',
      'Second card: higher or lower than the first. Ace is high. The same rank is a redraw.',
      'Third card: inside or outside the first two. Landing on either edge is a redraw.',
      'Fourth card: name the suit. Finish all four and you rode the bus. A miss ends the ride.'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: 8,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 1 }
  },
  {
    id: 'most_likely_to_drink',
    name: 'Most Likely to Drink',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#9F1239' }
    ],
    rules: [
      'A situation appears. Most likely to start a toast. Most likely to lose the group.',
      'Count to three and point. Everyone points at one player.',
      'Tap the player the room landed on.',
      'That player takes the penalty on the card: a sip, or two. Anyone can pass.',
      'There is no score. The next situation is a new point.'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 10,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 8 }
  },
  {
    id: 'first_to_five',
    name: 'First to Five',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#F97316' }
    ],
    rules: [
      'A topic appears for the whole room. Songs from the 90s, pizza toppings, and so on.',
      'Say the answers out loud. The first player to name five taps their name.',
      'The room checks the list. Five real answers score one point.',
      'A miss locks that player out of the round so someone else can finish.',
      'The highest score after the last topic wins.'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: 10,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 6 }
  },
  {
    id: 'know_me',
    name: 'How Well Do You Know Me?',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#0F766E' }
    ],
    rules: [
      'One player is the subject. Friends, a partner, or the whole group predict how they would answer.',
      'Pass the phone. Each predictor locks a choice. Other guesses stay hidden.',
      'Then the subject locks the real answer while everyone else looks away.',
      'A matching guess scores one point for that predictor.',
      'The subject rotates each round. The highest score knows the room best.'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: 10,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 5 }
  },
  {
    id: 'love_language_showdown',
    name: 'Love Language Showdown',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#DB2777' }
    ],
    rules: [
      'A short scenario offers five ways to feel cared for',
      'Each partner privately picks what they would want',
      'The phone reveals both choices side by side',
      'Talk about the match or the difference',
      'At the end, see which love language each of you reached for'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: 2,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 6 }
  },
  {
    id: 'just_one',
    name: 'Just One',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#5B4BFF' }
    ],
    rules: [
      'One player is the guesser and looks away. Everyone else sees the secret word.',
      'Pass the phone. Each other player writes exactly one word as a clue.',
      'Matching clues are wiped, and so is any clue that gives away the secret word.',
      'The guesser sees only the clues that survived, with no names attached.',
      'One correct guess scores a point for the table. The guesser rotates each round.'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 8,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 5 }
  },
  {
    id: 'finish_the_story',
    name: 'Finish the Story',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#C4842A' }
    ],
    rules: [
      'The app opens with one sentence. Read it out loud.',
      'Pass the phone. Each player adds exactly one sentence.',
      'The next writer can see the story so far.',
      'Keep going until every player has written once for each lap.',
      'At the end, the full story stays on screen and the app reads it aloud.'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: 10,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 1 }
  },
  {
    id: 'red_flag',
    name: 'Red Flag',
    category: 'Party',
    modes: [
      { id: 'party', name: 'Party', accentColor: '#E11D48' }
    ],
    rules: [
      'Two date ideas appear',
      'Each player secretly adds one dealbreaker to one date',
      'Dealbreakers are shown with no names',
      'The room picks the date they would still take',
      'Players whose dealbreaker is on that date score'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 8,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 5 }
  },
  {
    id: 'caption_this',
    name: 'Caption This',
    category: 'Party',
    modes: [
      { id: 'emoji', name: 'Emoji scene', accentColor: '#0284C7' },
      { id: 'photo', name: 'Real photo', accentColor: '#F8D477' }
    ],
    rules: [
      'Show an emoji scene, or hold up a real photo',
      'Each player writes one caption in private',
      'Captions are shuffled and read with no names',
      'Everyone votes for the best caption and cannot vote for their own',
      'Authors are revealed after the vote. Every vote is a point'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 8,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 5 }
  },
  {
    id: 'punchlines',
    name: 'Punchlines',
    category: 'Party',
    modes: [
      { id: 'party', name: 'Party', accentColor: '#F5C518' }
    ],
    rules: [
      'Everyone writes a funny answer to the same prompt',
      'Answers are shuffled and read with no names',
      'Each player votes for a favorite and cannot vote for their own',
      'Authors are revealed only after every vote is locked',
      'Every vote is a point'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 8,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 5 }
  },
  {
    id: 'twenty_questions',
    name: '20 Questions',
    category: 'Party',
    modes: [
      { id: 'people', name: 'People', accentColor: '#FDE68A' },
      { id: 'places', name: 'Places', accentColor: '#14B8A6' },
      { id: 'things', name: 'Things', accentColor: '#2EE6A6' }
    ],
    rules: [
      'One player picks a secret from three cards',
      'Everyone else asks yes-or-no questions out loud',
      'Each answer uses one of the 20',
      'A shared timer runs for the whole round',
      'Guessers score if they name it. The keeper scores if they are stumped'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: 12,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 4 }
  },
  {
    id: 'werewolf',
    name: 'Werewolf',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#7C3AED' }
    ],
    rules: [
      'Pass the phone. Each player privately sees one role: Villager, Werewolf, Seer, or Doctor.',
      'Night — the pack chooses someone to eliminate. The Seer checks one player. The Doctor protects one player.',
      'Day — the phone announces who was lost. The living players talk, then vote in secret.',
      'The most votes is eliminated and their role is revealed. A tie removes nobody.',
      'The village wins when every werewolf is out. Werewolves win when they equal or outnumber the living village.'
    ],
    setupConstraints: {
      minPlayers: 4,
      maxPlayers: 12,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'hot_takes',
    name: 'Hot Takes',
    category: 'Party',
    modes: [
      { id: 'mild', name: 'Mild', accentColor: '#FFD166' },
      { id: 'spicy', name: 'Spicy', accentColor: '#FF4D2E' },
      { id: 'uncensored', name: 'Uncensored', accentColor: '#9D2348', warning: 'Adults only' }
    ],
    rules: [
      'Read the hot take out loud',
      'Each player secretly agrees or disagrees',
      'The minority has to defend their side',
      'The majority votes on whether the defense landed',
      'A convinced room scores a point for every minority player'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 12,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 5 }
  },
  {
    id: 'anonymous_roast_battle',
    name: 'Anonymous Roast Battle',
    category: 'Party',
    modes: [
      { id: 'friendly', name: 'Friendly', accentColor: '#FDFD4E' },
      { id: 'savage', name: 'Savage', accentColor: '#9D36F6' },
      { id: 'uncensored', name: 'Uncensored', accentColor: '#551080', warning: 'Adults only' }
    ],
    rules: [
      'Choose a guest of honor',
      'Each player secretly writes one roast',
      'Roasts are shuffled and read with no names attached',
      'Everyone votes for the funniest roast',
      'Authors are revealed only after the votes are locked'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: 16,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds', target: 5 }
  },
  {
    id: 'uncensored_couples',
    name: 'Uncensored Couples',
    category: 'Party',
    modes: [
      { id: 'fun', name: 'Fun & Personal', accentColor: '#FDFD4E' },
      { id: 'romantic', name: 'Romantic & Flirty', accentColor: '#FF8AD8' },
      { id: 'uncensored', name: 'Uncensored', accentColor: '#FF4B5C', warning: 'Adults only' },
      { id: 'mixed', name: 'Mixed', accentColor: '#9D36F6', warning: 'Adults only' }
    ],
    rules: [
      'Partner A answers privately',
      'Partner B predicts those answers',
      'Matching answers score one point',
      'Skipped questions stay out of the percentage',
      'See your compatibility at the end'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: 2,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'score' }
  },
  {
    id: 'matching_tiles',
    name: 'Matching Tiles',
    category: 'Party',
    modes: [
      { id: 'flirty', name: 'Flirty', accentColor: '#FDFD4E' },
      { id: 'spicy', name: 'Spicy', accentColor: '#A020F0', warning: 'Adults only' },
      { id: 'extreme', name: 'Extreme', accentColor: '#551080', warning: 'Adults only' }
    ],
    rules: [
      'Players take turns flipping two tiles',
      'A match unlocks a challenge the finder can do or assign',
      'Anyone can skip a challenge with no penalty',
      'Matched tiles stay face up',
      'The most pairs wins, and ties share the win'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'score' }
  },
  {
    id: 'rapid_fire_challenge',
    name: 'Rapid-Fire',
    category: 'Party',
    modes: [
      { id: 'fun', name: 'Fun & Embarrassing', accentColor: '#FDFD4E' },
      { id: 'spicy', name: 'Flirty & Spicy', accentColor: '#FF6B9D', warning: 'Adults only' },
      { id: 'extreme', name: 'Extreme 18+', accentColor: '#FF3B4A', warning: 'Adults only' }
    ],
    rules: [
      'Players take turns on one phone',
      'Name 3 things before the timer hits zero',
      'The group judges whether the answers count',
      'A valid finish scores, a miss scores nothing',
      'Highest score wins, and ties share the crown'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'rounds' }
  },
  {
    id: 'truth_or_dare',
    name: 'Truth or Dare',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#3498DB' },
      { id: 'friends', name: 'Friends', accentColor: '#9B59B6' },
      { id: 'couple', name: 'Couple', accentColor: '#FF1493' },
      { id: 'party', name: 'Party', accentColor: '#F39C12' },
      { id: 'drunk', name: 'Drunk', accentColor: '#E67E22', warning: 'Adults only' },
      { id: 'dirty', name: 'Dirty', accentColor: '#C0392B', warning: 'Adults only' },
      { id: 'extreme', name: 'Extreme', accentColor: '#8B0000', warning: 'Adults only' }
    ],
    rules: [
      'A random player is selected as the victim',
      'Choose Truth or Dare',
      'Complete the task immediately',
      'Refusal or lying results in a penalty',
      'Game continues until players exit'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: true
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'never_have_i_ever',
    name: 'Never Have I Ever',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#4ECDC4' },
      { id: 'friends', name: 'Friends', accentColor: '#9B59B6' },
      { id: 'couple', name: 'Couple', accentColor: '#FF1493' },
      { id: 'teens', name: 'Teens', accentColor: '#1ABC9C' },
      { id: 'party', name: 'Party', accentColor: '#F39C12' },
      { id: 'drunk', name: 'Drunk', accentColor: '#E67E22', warning: 'Adults only' },
      { id: 'dirty', name: 'Dirty', accentColor: '#C0392B', warning: 'Adults only' },
      { id: 'extreme', name: 'Extreme', accentColor: '#8B0000', warning: 'Adults only' }
    ],
    rules: [
      'Read the statement out loud',
      'If you have done it, take a drink',
      'If you have never done it, you are safe',
      'You may skip but must take a double shot',
      'Continue until everyone is out of secrets'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'would_you_rather',
    name: 'Would You Rather',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#9B59B6' },
      { id: 'friends', name: 'Friends', accentColor: '#9B59B6' },
      { id: 'couple', name: 'Couple', accentColor: '#FF1493' },
      { id: 'teens', name: 'Teens', accentColor: '#1ABC9C' },
      { id: 'party', name: 'Party', accentColor: '#F39C12' },
      { id: 'drunk', name: 'Drunk', accentColor: '#E67E22', warning: 'Adults only' },
      { id: 'dirty', name: 'Dirty', accentColor: '#C0392B', warning: 'Adults only' },
      { id: 'extreme', name: 'Extreme', accentColor: '#8B0000', warning: 'Adults only' }
    ],
    rules: [
      'Read both options out loud',
      'Everyone votes simultaneously on count of three',
      'Thumbs Up = Option 1, Thumbs Down = Option 2',
      'Minority group must drink',
      'If tied 50/50, everyone drinks'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'fuck_marry_kill',
    name: 'Fuck Marry Kill',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#FF6B6B' },
      { id: 'challenger', name: 'Challenger', accentColor: '#FF6B6B' }
    ],
    rules: [
      'Read the three names on the card',
      'Decide: F*** (one night), Marry (forever), Kill (eliminate)',
      'Swipe the card to move to the next round',
      'Be honest with your choices',
      'Game continues until you exit'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'true_false_trivia',
    name: 'True False Trivia',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#4ECDC4' },
      { id: 'challenger', name: 'Challenger', accentColor: '#4ECDC4' }
    ],
    rules: [
      'Read the statement on the card',
      'Tap the card to reveal if it\'s True or False',
      'Read the explanation to learn more',
      'Swipe the card to move to the next question',
      'Game continues until you exit'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'what_if',
    name: 'What if',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#6366F1' },
      { id: 'challenger', name: 'Challenger', accentColor: '#6366F1' }
    ],
    rules: [
      'Tap the card to reveal the question',
      'Discuss the scenario with your group',
      'Vote when ready or wait for timer',
      'Minority group must explain their choice',
      'Game continues until you exit'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'truth_or_drink',
    name: 'Truth or Drink',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#DC2626' },
      { id: 'challenger', name: 'Challenger', accentColor: '#DC2626' }
    ],
    rules: [
      'Tap the card to reveal the truth question',
      'Answer honestly or take a drink',
      'You have 30 seconds to answer',
      'Skip means you must drink',
      'Game continues until you exit'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'kings_cup',
    name: "King's Cup",
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#BE123C' },
      { id: 'challenger', name: 'Challenger', accentColor: '#BE123C' }
    ],
    rules: [
      'Each card has a rule that everyone must follow',
      'Tap the card to reveal the rule',
      'Swipe the card to move to the next card',
      'Follow the rule immediately',
      'The last King card drawn must drink the cup!',
      'Game continues until all cards are drawn'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'kiss_game',
    name: 'Kiss game',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#E11D48' },
      { id: 'challenger', name: 'Challenger', accentColor: '#E11D48' }
    ],
    rules: [
      'Spin the wheel to select a kissing game',
      'Follow the rules for the selected game',
      'Have fun and respect boundaries',
      'Game continues until you exit'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'spin_the_wheel',
    name: 'Spin the wheel',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#FF6B9D' },
      { id: 'challenger', name: 'Challenger', accentColor: '#FF6B9D' }
    ],
    rules: [
      'Spin the wheel to randomly select a game type',
      'Games include: Truth, Dare, Never Have I Ever, Would You Rather, Who\'s Most Likely, HUM, Choose Someone, Group Drinking, Category',
      'A card will appear showing the selected game statement',
      'Follow the penalty instructions (taking sips or drinks)',
      'Tap Done to continue and spin again',
      'Game continues until you exit'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'guess_the_emoji',
    name: 'Guess The Emoji',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#FFD700' },
      { id: 'challenger', name: 'Challenger', accentColor: '#FFD700' }
    ],
    rules: [
      'Look at the emoji combination on the card',
      'Guess what phrase, movie, song, or concept it represents',
      'You have 30 seconds to guess',
      'Tap "Reveal" to see the answer',
      'Tap "Skip" to move to the next card without revealing',
      'Game continues until you exit'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'most_likely_to',
    name: 'Most Likely To',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#7c3aed' },
      { id: 'challenger', name: 'Challenger', accentColor: '#7c3aed' }
    ],
    rules: [
      'Tap the card to reveal the question',
      'Read the "Who is most likely to..." statement',
      'Discuss and vote on who fits the description',
      'Swipe the card to move to the next question',
      'Be honest and have fun!',
      'Game continues until you exit'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'dice_of_love',
    name: 'Dice of love',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#EC4899' },
      { id: 'challenger', name: 'Challenger', accentColor: '#EC4899' }
    ],
    rules: [
      'Roll the dice to get a random action and body part',
      'Perform the action on the selected body part',
      'You can roll again for a new combination',
      'Have fun and respect boundaries',
      'Game continues until you exit'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'this_or_that',
    name: 'This or That',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#F59E0B' },
      { id: 'challenger', name: 'Challenger', accentColor: '#F59E0B' }
    ],
    rules: [
      'Roll the dice to get a random action and body part combination',
      'Perform the action on the selected body part',
      'You can roll again for a new combination',
      'Have fun and respect boundaries',
      'Game continues until you exit'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'trivia',
    name: 'Trivia',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#1ABC9C' },
      { id: 'challenger', name: 'Challenger', accentColor: '#1ABC9C' }
    ],
    rules: [
      'Answer questions within the time limit',
      'You have 60 seconds per question',
      'You have 3 lives - wrong answers cost a life',
      'Complete all 10 questions to win',
      'Game ends if you run out of time or lives',
      'Have fun and test your knowledge!'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'do_or_drink',
    name: 'DO or Drink',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#00f2ff' },
      { id: 'challenger', name: 'Challenger', accentColor: '#00f2ff' }
    ],
    rules: [
      'Tap the card to reveal the dare',
      'You have 60 seconds to complete the dare',
      'Tap "Done" if you complete the dare successfully',
      'Tap "Skip" if you cannot complete it',
      'Skipping means you must drink!',
      'Complete the dare or take the shot',
      'Game continues until all cards are drawn'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'paranoia',
    name: 'Paranoia',
    category: 'Party',
    modes: [
      { id: 'simple', name: 'Simple', accentColor: '#9B59B6' },
      { id: 'challenger', name: 'Challenger', accentColor: '#E74C3C' }
    ],
    rules: [
      'Add at least 3 players to start',
      'Pass phone to current player',
      'Player secretly reveals a question',
      'Player chooses who is the answer',
      'Accused person can drink to reveal or stay safe'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'spin_the_bottle',
    name: 'Spin the Bottle',
    category: 'Party',
    modes: [
      { id: 'friends', name: 'Friends', accentColor: '#9B59B6' },
      { id: 'boyfriend', name: 'Boyfriend', accentColor: '#FF1493' },
      { id: 'girlfriend', name: 'Girlfriend', accentColor: '#FF1493' },
      { id: 'couple', name: 'Couple', accentColor: '#FF1493' },
      { id: 'teens', name: 'Teens', accentColor: '#1ABC9C' },
      { id: 'party', name: 'Party', accentColor: '#F39C12' },
      { id: 'drunk', name: 'Drunk', accentColor: '#E67E22', warning: 'Adults only' },
      { id: 'dirty', name: 'Dirty', accentColor: '#C0392B', warning: 'Adults only' },
      { id: 'hot', name: 'Hot', accentColor: '#C0392B', warning: 'Adults only' },
      { id: 'extreme', name: 'Extreme', accentColor: '#8B0000', warning: 'Adults only' },
      { id: 'disgusting', name: 'Disgusting', accentColor: '#8B0000', warning: 'Adults only' }
    ],
    rules: [
      'Add at least 2 players to start',
      'Spin the bottle to select a performer',
      'Spin again to select a receiver',
      'Complete the challenge or take a drink',
      'Game continues until players exit'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'mainstream_or_adult_film',
    name: 'Mainstream or Adult Film',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#FF4444' }
    ],
    rules: [
      'Guess if the movie title is mainstream or adult film parody',
      'You have 15 seconds per question',
      'Tap "ADULT FILM" or "REAL MOVIE" to answer',
      'Correct answers increase your score',
      'Wrong answers or timeouts move to next question',
      'Complete all questions to see your final score'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'startup_or_scam',
    name: 'Start Up or Scam',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#00E676' }
    ],
    rules: [
      'Guess if the business idea is a real startup or a scam/fiction',
      'You have 15 seconds per question',
      'Tap "REAL START-UP" or "SCAM / FICTION" to answer',
      'Correct answers increase your score',
      'Wrong answers or timeouts move to next question',
      'Complete all questions to see your final score'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'florida_man',
    name: 'Florida Man',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#2ECC71' }
    ],
    rules: [
      'Guess if the Florida Man story is fact or fiction',
      'You have 15 seconds per question',
      'Tap "FACT (Florida Man)" or "FICTION" to answer',
      'Correct answers increase your score',
      'Wrong answers or timeouts move to next question',
      'Complete all questions to see your final score'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'info_vs_infox',
    name: 'Info vs InfoX',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#0984e3' }
    ],
    rules: [
      'Guess if the statement is true (INFO) or false (INFOX)',
      'You have 15 seconds per question',
      'Tap "INFO" or "INFOX" to answer',
      'Correct answers increase your score',
      'Wrong answers or timeouts move to next question',
      'Complete all questions to see your final score'
    ],
    setupConstraints: {
      minPlayers: 1,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'fun_trivia',
    name: 'Fun Trivia',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#4B0082' }
    ],
    rules: [
      'Add at least 2 players to start',
      'Each player can answer the trivia question',
      'Tap to reveal the answer',
      'Award points to players who answer correctly',
      'Skip questions if needed',
      'Complete all questions to see the winner'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'rapid_fire',
    name: 'Rapid Fire',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#8A2BE2' }
    ],
    rules: [
      'Add at least 2 players to start',
      'Set the number of questions (5 to 15)',
      'Read the question aloud',
      'First player to answer gets the point',
      'Skip questions if needed',
      'Complete all questions to see the winner'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'sticky_situation',
    name: 'Sticky Situation',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#A020F0' }
    ],
    rules: [
      'Add at least 2 players to start',
      'Set the number of situations (1 to 15)',
      'Read the situation out loud',
      'Vote on who had the best answer',
      'Award a point to the winner',
      'Skip situations if needed',
      'Complete all situations to see the winner'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'charades',
    name: 'Charades',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#9D36F6' }
    ],
    rules: [
      'Divide players into two teams and have each team nominate a player to be their mime',
      'The mime takes a word and acts it out in front of their team',
      'Each team gets 1 minute to correctly guess the word that their mime is acting out',
      'A correct answer scores 1 point for the team',
      'First team to complete all rounds wins the game',
      'The opposing team cannot say anything during the turn!'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'pig',
    name: 'Pig',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#FF8C42' }
    ],
    rules: [
      'Players take turns rolling a single die, aiming to accumulate points',
      'After each roll, choose to risk continuing or hold and add score',
      'Rolling a 1 ends turn immediately with zero points for that round',
      'Balance risk versus reward as you push your luck each turn',
      'First player to reach target score wins the game'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'the_password_is',
    name: 'The Password is',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#9D36F6' }
    ],
    rules: [
      'Players work in teams to convey specific words to their teammates using just one-word clues',
      'Both teams are trying to guess the same word',
      'Players must be both concise and clever with their hints',
      'The goal is to get your teammate to guess the word before the opposing team',
      'Clue Givers offer a one-word clue about the given word',
      'The Guesser from the starting team attempts to identify the word',
      'If they guess correctly, their team scores a point',
      'If the first guess misses the mark, the opposing team takes their shot',
      'Play continues until one of the Guessers successfully pins down the word',
      'At the culmination of the agreed rounds, the team racking up the most points clinches victory'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'read_my_lips',
    name: 'Read My Lips',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#9D36F6' }
    ],
    rules: [
      'Players take turns attempting to understand a spoken sentence by relying solely on their ability to read lips',
      'As each player grapples with the nuances of lip movements and the absence of sound, the resulting guesses often lead to laughter and surprise',
      'The player with the most correct guesses at the end claims victory',
      'Press the Let\'s Play button on this page',
      'Gather your players and decide on the number of rounds or questions you\'d like to play',
      'Enter each player\'s name into the app',
      'Specify the number of questions each person will attempt to lip-read using the app',
      'The app randomly selects one player to be the "Reader" and the other players to be the "Guessers"',
      'The app provides the Reader with a sentence',
      'The Reader faces the Guesser(s) and articulates the sentence clearly, mouthing each word without making any sound',
      'If the Guesser correctly identifies the sentence, they earn a point. If not, no points are awarded for that round',
      'After each round, roles rotate among the players. If there are more than two participants, the app continues to assign roles',
      'The game continues, repeating the previous steps until each player has had an opportunity to guess the set number of sentences',
      'The winner is the player who scores the most amount of points at the end of the game'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'challenge_champion',
    name: 'Challenge Champion',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#9D36F6' }
    ],
    rules: [
      'Players compete to excel in creative challenges, with one player acting as the judge each round',
      'The goal is to perform tasks in the most innovative or entertaining way to win points',
      'The player who earns the most points by the end of the game is the Challenge Champion',
      'Add at least 3 players to start',
      'Choose a category and number of challenges',
      'The app selects the first judge',
      'The judge reads a challenge aloud and all players except the judge perform',
      'The judge awards 1 point to the winning player',
      'A new judge is selected for the next round',
      'Complete all challenges to see the winner'
    ],
    setupConstraints: {
      minPlayers: 3,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'through_the_green_glass_door',
    name: 'Through the Green Glass Door',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#9D36F6' }
    ],
    rules: [
      'Choose a player to kick-start the game with the announcement, "Through the Green Glass Door, I am able to bring..." followed by their chosen item',
      'This player takes on the role of the rule-maker, crafting a covert standard that governs which items can traverse the threshold of the Green Glass Door',
      'For instance, if the secret stipulation is items with repeating letters, they might say, "I am able to bring a kitten"',
      'The remaining players then take turns attempting to figure out the hidden rule by proposing various items they wish to bring through the door',
      'MILK DOESN\'T GO THROUGH THE DOOR!',
      'Select one person as the gatekeeper of the Green Glass Door. This individual is tasked with establishing a rule that others must decipher to bring something through the door',
      '"Behind the Green Glass Door" is a word game where one person knows a secret rule about what can and cannot go "behind the green glass door"',
      'The other players try to figure out the rule by suggesting objects and being told whether they can or cannot go through the door',
      'For example, the secret rule might be only items with paired letters. Alternatively, it could be only items that contain a certain feature, like double letters in their names',
      'Tailor the subtlety of the hint to suit the group\'s age',
      'Begin by stating "Behind the Green Glass Door, I can bring..." then mention an object that abides by your pattern',
      'Proceed to inquire "What can you bring?" to everybody',
      'The other players are unaware at first, but they must name an object that conforms to your hidden criterion',
      'If they suggest something that doesn\'t align with your rule, you must inform them "Unfortunately, that can\'t pass through the Green Glass Door"',
      'If nobody says anything that can go through the door, give another example of something that can go behind the green glass door',
      'Continue the game until the participants begin to realize they must offer something that adheres to the rule you\'ve conceived',
      'Some may remain perplexed, which is part of the amusement'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'blabble',
    name: 'Blabble',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#9D36F6' }
    ],
    rules: [
      'One player acts as the host who enters the names of all players and chooses the total number of questions (aka Blabbles) to determine the game\'s length',
      'The app then displays an English phrase to the host, who then shows the scrambled version to all players',
      'Players try to read the jumbled phrase aloud and guess the correct phrase',
      'The first player to correctly yell out the gibberish phrase scores a point, and the player with the most points at the end of the game wins'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'thumbs_up_thumbs_down',
    name: 'Thumbs Up Thumbs Down',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#9D36F6' }
    ],
    rules: [
      'It\'s not about what you like, but what you think everyone else will choose',
      'When presented with a question, will you thumbs up for the first option or thumbs down for the second?',
      'Remember, you\'re aiming to match the majority! It\'s all about predicting the group\'s vibe and riding that wave',
      'Designate one person to be the host who holds the phone and announces all questions to the group',
      'The host can also participate in the game',
      'The app displays a binary question, such as "Beach or Mountains?"',
      'The host reads this question aloud and says "3, 2, 1, go!"',
      'All players must quickly decide and indicate their choice by either sticking their thumbs up or down',
      'A thumbs-up always corresponds to the first option, while a thumbs-down always denotes the second',
      'Once votes are cast, players compare choices',
      'The host taps on the ✓ mark for being in the majority or the ✗ mark for being in the minority for each player',
      'Only players who were in the majority score points',
      'After the reveal, dive into playful debates, light-hearted teasing, and spirited discussions',
      'Once ready for the next round, the host presses the \'Next Question\' button',
      'This cycle continues until all questions have been posed',
      'At the game\'s conclusion, the app reveals the total points for each player, with the highest scorer declared the winner'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'impostor',
    name: 'Impostor',
    category: 'Party',
    modes: [
      { id: 'original', name: 'Original', accentColor: '#FF5722' }
    ],
    rules: [
      'Draw Roles: Everyone draws a role. Most players see the secret word, but impostors see nothing.',
      'Give Clues: Players take turns giving hints about the secret word (impostors must fake it without knowing the word).',
      'Unmask Impostors: The group discusses and tries to identify who doesn\'t actually know the word.',
      'Vote & Win: If the group finds all impostors, they win. If impostors stay hidden or guess the word, impostors win!',
      'Game Modes: You can either play Question-Answer (players ask each other questions about the word) or One-Word (each player says one word related to the secret word).'
    ],
    setupConstraints: {
      minPlayers: 2,
      maxPlayers: Infinity,
      requiresModeSelection: false,
      rewardOptional: true
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'manual' }
  },
  {
    id: 'word_wizards',
    name: 'Word Wizards',
    category: 'Party',
    modes: [
      { id: 'explain', name: 'Explain', accentColor: '#F5A623' },
      { id: 'act', name: 'Act', accentColor: '#F5A623' },
      { id: 'draw', name: 'Draw', accentColor: '#F5A623' },
      { id: 'hum', name: 'Hum', accentColor: '#F5A623' },
      { id: 'one_word', name: 'One Word', accentColor: '#F5A623' }
    ],
    rules: [
      'Choose Teams & Modes: Split into competing teams and pick which game modes to play with.',
      'Express & Guess: You have 60 seconds to express as many words as possible using the selected modes while your team guesses. Score +1 for correct, -1 for wrong. You can skip three words per round.',
      'Pass & Win: When time runs out, pass the phone to the next player. Team with most points claims victory!'
    ],
    setupConstraints: {
      minPlayers: 4,
      maxPlayers: Infinity,
      requiresModeSelection: true,
      rewardOptional: false
    },
    stateMachine: {},
    contentProvider: {},
    endCondition: { type: 'score' }
  }
];


export default function DashboardScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { username: profileUsername } = useUserProfile();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [shelf, setShelf] = useState<ShelfId>('start_here');
  const [starredOnly, setStarredOnly] = useState(false);
  const [playerFilter, setPlayerFilter] = useState<PlayerFilter>('any');
  const [playerMenuOpen, setPlayerMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinPlayerName, setJoinPlayerName] = useState('');
  const [joinRoomCode, setJoinRoomCode] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const { animatedStyle: fadeStyle, animate: animateFade } = useFadeIn();

  useEffect(() => {
    animateFade();
  }, []);

  const filteredGames = games.filter(game => {
    const onShelf = shelvesFor(game.id).includes(shelf);
    const matchesSearch = game.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchesStar = !starredOnly || isFavorite(game.id);
    return onShelf && matchesSearch && matchesStar && matchesPlayers(game, playerFilter);
  });
  const visibleIds = new Set(filteredGames.map(game => game.id));
  const groups = SUBCATEGORIES[shelf]
    .map(group => ({
      ...group,
      games: group.gameIds
        .map(id => filteredGames.find(game => game.id === id))
        .filter((game): game is GameSpec => Boolean(game))
    }))
    .filter(group => group.games.length > 0);
  const placedIds = new Set(SUBCATEGORIES[shelf].flatMap(group => group.gameIds));
  const ungrouped = filteredGames.filter(game => visibleIds.has(game.id) && !placedIds.has(game.id));
  if (ungrouped.length > 0) {
    for (let index = 0; index < ungrouped.length; index += 6) {
      const slice = ungrouped.slice(index, index + 6);
      groups.push({
        id: `${shelf}-more-${index}`,
        title: 'More',
        gameIds: slice.map(game => game.id),
        games: slice
      });
    }
  }
  const playerLabel = PLAYER_OPTIONS.find(option => option.id === playerFilter)?.label ?? 'Players';

  const handleGamePress = (gameId: GameId) => {
    if (gameId === 'seven_second_tension') {
      router.push('/seven-second-tension-rules' as any);
    } else if (gameId === 'secret_pick') {
      router.push('/secret-pick-rules' as any);
    } else if (gameId === 'spicy_scattergories') {
      router.push('/spicy-scattergories-rules' as any);
    } else if (gameId === 'rank_the_room') {
      router.push('/rank-the-room-rules' as any);
    } else if (gameId === 'flirt_or_fault') {
      router.push('/flirt-or-fault-rules' as any);
    } else if (gameId === 'confessional_count') {
      router.push('/confessional-count-rules' as any);
    } else if (gameId === 'two_truths_after_dark') {
      router.push('/two-truths-after-dark-rules' as any);
    } else if (gameId === 'chain_reaction') {
      router.push('/chain-reaction-rules' as any);
    } else if (gameId === 'ride_the_bus') {
      router.push('/ride-the-bus-rules' as any);
    } else if (gameId === 'most_likely_to_drink') {
      router.push('/most-likely-to-drink-rules' as any);
    } else if (gameId === 'first_to_five') {
      router.push('/first-to-five-rules' as any);
    } else if (gameId === 'know_me') {
      router.push('/know-me-rules' as any);
    } else if (gameId === 'love_language_showdown') {
      router.push('/love-language-showdown-rules' as any);
    } else if (gameId === 'caption_this') {
      router.push('/caption-this-rules' as any);
    } else if (gameId === 'red_flag') {
      router.push('/red-flag-rules' as any);
    } else if (gameId === 'punchlines') {
      router.push('/punchlines-rules' as any);
    } else if (gameId === 'twenty_questions') {
      router.push('/twenty-questions-rules' as any);
    } else if (gameId === 'just_one') {
      router.push('/just-one-rules' as any);
    } else if (gameId === 'finish_the_story') {
      router.push('/finish-the-story-rules' as any);
    } else if (gameId === 'werewolf') {
      router.push('/werewolf-rules' as any);
    } else if (gameId === 'hot_takes') {
      router.push('/hot-takes-rules' as any);
    } else if (gameId === 'anonymous_roast_battle') {
      router.push('/anonymous-roast-battle-rules' as any);
    } else if (gameId === 'uncensored_couples') {
      router.push('/uncensored-couples-rules' as any);
    } else if (gameId === 'matching_tiles') {
      router.push('/matching-tiles-rules' as any);
    } else if (gameId === 'rapid_fire_challenge') {
      router.push('/rapid-fire-challenge-rules' as any);
    } else if (gameId === 'truth_or_dare') {
      // New Truth or Dare flow: rules -> setup -> game
      router.push('/truth-or-dare-rules' as any);
    } else if (gameId === 'never_have_i_ever') {
      // Never Have I Ever flow: rules -> setup -> game
      router.push('/never-have-i-ever-rules' as any);
    } else if (gameId === 'would_you_rather') {
      // Would You Rather flow: rules -> setup -> game
      router.push('/would-you-rather-rules' as any);
    } else if (gameId === 'fuck_marry_kill') {
      // Fuck Marry Kill flow: rules -> setup -> game
      router.push('/fuck-marry-kill-rules' as any);
    } else if (gameId === 'true_false_trivia') {
      // True False Trivia flow: rules -> setup -> game
      router.push('/true-false-trivia-rules' as any);
    } else if (gameId === 'what_if') {
      // What if flow: rules -> setup -> game
      router.push('/what-if-rules' as any);
    } else if (gameId === 'truth_or_drink') {
      // Truth or Drink flow: rules -> setup -> game
      router.push('/truth-or-drink-rules' as any);
    } else if (gameId === 'kings_cup') {
      // King's Cup flow: rules -> setup -> game
      router.push('/kings-cup-rules' as any);
    } else if (gameId === 'kiss_game') {
      // Kiss game flow: rules -> setup -> game
      router.push('/kiss-game-rules' as any);
    } else if (gameId === 'spin_the_wheel') {
      // Spin the wheel flow: rules -> setup -> game
      router.push('/spin-the-wheel-rules' as any);
    } else if (gameId === 'guess_the_emoji') {
      // Guess The Emoji flow: rules -> setup -> game
      router.push('/guess-the-emoji-rules' as any);
    } else if (gameId === 'most_likely_to') {
      // Most Likely To flow: rules -> setup -> game
      router.push('/most-likely-to-rules' as any);
    } else if (gameId === 'dice_of_love') {
      // Dice of love flow: rules -> setup -> game
      router.push('/dice-of-love-rules' as any);
    } else if (gameId === 'this_or_that') {
      // This or That flow: rules -> setup -> game
      router.push('/this-or-that-rules' as any);
    } else if (gameId === 'trivia') {
      // Trivia flow: rules -> setup -> game
      router.push('/trivia-rules' as any);
    } else if (gameId === 'do_or_drink') {
      // DO or Drink flow: rules -> setup -> game
      router.push('/do-or-drink-rules' as any);
    } else if (gameId === 'paranoia') {
      // Paranoia flow: rules -> setup -> game
      router.push('/paranoia-rules' as any);
    } else if (gameId === 'spin_the_bottle') {
      // Spin the Bottle flow: rules -> setup -> game
      router.push('/spin-the-bottle-rules' as any);
    } else if (gameId === 'mainstream_or_adult_film') {
      // Mainstream or Adult Film flow: rules -> game
      router.push('/mainstream-or-adult-film-rules' as any);
    } else if (gameId === 'startup_or_scam') {
      // Start Up or Scam flow: rules -> game
      router.push('/startup-or-scam-rules' as any);
    } else if (gameId === 'florida_man') {
      // Florida Man flow: rules -> game
      router.push('/florida-man-rules' as any);
    } else if (gameId === 'info_vs_infox') {
      // Info vs InfoX flow: rules -> game
      router.push('/info-vs-infox-rules' as any);
    } else if (gameId === 'fun_trivia') {
      // Fun Trivia flow: rules -> game
      router.push('/fun-trivia-rules' as any);
    } else if (gameId === 'rapid_fire') {
      // Rapid Fire flow: rules -> game
      router.push('/rapid-fire-rules' as any);
    } else if (gameId === 'sticky_situation') {
      // Sticky Situation flow: rules -> game
      router.push('/sticky-situation-rules' as any);
    } else if (gameId === 'charades') {
      // Charades flow: rules -> game
      router.push('/charades-rules' as any);
    } else if (gameId === 'pig') {
      // Pig flow: rules -> game
      router.push('/pig-rules' as any);
    } else if (gameId === 'the_password_is') {
      // The Password is flow: rules -> game
      router.push('/the-password-is-rules' as any);
    } else if (gameId === 'read_my_lips') {
      // Read My Lips flow: rules -> game
      router.push('/read-my-lips-rules' as any);
    } else if (gameId === 'challenge_champion') {
      // Challenge Champion flow: rules -> game
      router.push('/challenge-champion-rules' as any);
    } else if (gameId === 'through_the_green_glass_door') {
      // Through the Green Glass Door flow: rules -> game
      router.push('/through-the-green-glass-door-rules' as any);
    } else if (gameId === 'blabble') {
      // Blabble flow: rules -> game
      router.push('/blabble-rules' as any);
    } else if (gameId === 'thumbs_up_thumbs_down') {
      // Thumbs Up Thumbs Down flow: rules -> game
      router.push('/thumbs-up-thumbs-down-rules' as any);
    } else if (gameId === 'impostor') {
      // Impostor: show description and rules first
      router.push('/impostor-rules' as any);
    } else if (gameId === 'word_wizards') {
      // Word Wizards: rules -> setup -> game
      router.push('/word-wizards-rules' as any);
    } else {
      router.push({
        pathname: '/game-setup',
        params: { gameId }
      } as any);
    }
  };

  const renderTile = (game: GameSpec) => {
    const accent = gameColors[game.id as keyof typeof gameColors] || '#E879F9';
    const favorite = isFavorite(game.id);
    const image = gameCardImages[game.id];
    const badge = getGameBadge(game);
    const badgeNode = (floating: boolean) => badge ? (
      <View style={[styles.badge, floating && styles.badgeFloating]}>
        <Ionicons name="sparkles" size={12} color="#14532D" />
        <Text style={styles.badgeText}>{badge}</Text>
      </View>
    ) : null;
    return (
      <Pressable
        key={game.id}
        style={[styles.tile, { backgroundColor: cardBackground(accent) }]}
        onPress={() => handleGamePress(game.id as GameId)}
      >
        {image ? (
          <View style={styles.tileImageWrap}>
            <Image source={image} style={styles.tileImage} resizeMode="cover" />
            {badgeNode(true)}
          </View>
        ) : null}
        <View style={styles.tileBody}>
          {!image ? badgeNode(false) : null}
          <Text style={styles.tileTitle} numberOfLines={2}>{game.name}</Text>
          <Text style={styles.tileDescription} numberOfLines={4}>{getGameDescription(game)}</Text>
        </View>
        <Pressable
          style={styles.heartButton}
          hitSlop={10}
          onPress={(event) => {
            event.stopPropagation();
            toggleFavorite(game.id);
          }}
        >
          <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={16} color={favorite ? '#9D174D' : '#1A1A1A'} />
        </Pressable>
      </Pressable>
    );
  };

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups(current => ({ ...current, [groupId]: !current[groupId] }));
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Animated.View style={[styles.headerRow, fadeStyle]}>
        <Pressable
          style={styles.settingsIconButton}
          onPress={() => router.push('/settings' as any)}
          hitSlop={12}
        >
          <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
        </Pressable>
        <Pressable
          onPress={() => {
            if (profileUsername) setJoinPlayerName(profileUsername);
            setShowJoinModal(true);
          }}
        >
          <Text style={styles.joinGameButtonText}>{t('dashboard.joinGame')}</Text>
        </Pressable>
      </Animated.View>

      <View style={styles.filterRow}>
        <Pressable
          style={[styles.filterChip, starredOnly && styles.filterChipOn]}
          onPress={() => setStarredOnly(value => !value)}
        >
          <Ionicons name="star" size={14} color={starredOnly ? '#1A1A1A' : '#F5C518'} />
          <Text style={[styles.filterChipText, starredOnly && styles.filterChipTextOn]}>Starred</Text>
        </Pressable>
        <Pressable
          style={[styles.filterChip, playerFilter !== 'any' && styles.filterChipOn]}
          onPress={() => setPlayerMenuOpen(value => !value)}
        >
          <Ionicons name="people" size={14} color={playerFilter !== 'any' ? '#1A1A1A' : '#F9A8D4'} />
          <Text style={[styles.filterChipText, playerFilter !== 'any' && styles.filterChipTextOn]}>
            {playerFilter === 'any' ? 'Players' : playerLabel}
          </Text>
        </Pressable>
        <View style={styles.filterSpacer} />
        <Pressable
          style={[styles.searchButton, searchOpen && styles.searchButtonOn]}
          onPress={() => {
            setSearchOpen(value => !value);
            if (searchOpen) setSearchQuery('');
          }}
          hitSlop={8}
        >
          <Ionicons name={searchOpen ? 'close' : 'search'} size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      {playerMenuOpen && (
        <View style={styles.playerMenu}>
          {PLAYER_OPTIONS.map(option => (
            <Pressable
              key={option.id}
              style={[styles.playerOption, playerFilter === option.id && styles.playerOptionOn]}
              onPress={() => {
                setPlayerFilter(option.id);
                setPlayerMenuOpen(false);
              }}
            >
              <Text style={[styles.playerOptionText, playerFilter === option.id && styles.playerOptionTextOn]}>
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {searchOpen && (
        <View style={styles.searchField}>
          <Ionicons name="search" size={18} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search games"
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {groups.map(group => {
          const collapsed = Boolean(collapsedGroups[group.id]);
          return (
            <View key={group.id}>
              <Pressable style={styles.groupHeader} onPress={() => toggleGroup(group.id)}>
                <Text style={styles.sectionLabel}>{group.title}</Text>
                <View style={styles.groupMeta}>
                  <Text style={styles.groupCount}>{group.games.length}</Text>
                  <Ionicons name={collapsed ? 'chevron-down' : 'chevron-up'} size={18} color="#A1A1AA" />
                </View>
              </Pressable>
              {collapsed ? null : <View style={styles.grid}>{group.games.map(renderTile)}</View>}
            </View>
          );
        })}
        {groups.length === 0 && (
          <Text style={styles.empty}>
            {starredOnly ? 'No favorites in this collection yet. Tap the heart on a game.' : 'No games match that search.'}
          </Text>
        )}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabBar}
        contentContainerStyle={styles.tabBarContent}
      >
        {SHELVES.map(item => {
          const active = shelf === item.id;
          return (
            <Pressable
              key={item.id}
              style={[styles.tab, active && styles.tabOn]}
              onPress={() => setShelf(item.id)}
            >
              <Text style={[styles.tabText, active && styles.tabTextOn]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Modal
        visible={showJoinModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowJoinModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowJoinModal(false)}>
          <Pressable style={styles.joinModalContent} onPress={(event) => event.stopPropagation()}>
            <Text style={styles.joinModalTitle}>{t('dashboard.joinGame')}</Text>
            <TextInput
              style={styles.joinInput}
              placeholder="Player name"
              placeholderTextColor={theme.colors.textMuted}
              value={joinPlayerName}
              onChangeText={setJoinPlayerName}
              autoCapitalize="words"
            />
            <TextInput
              style={styles.joinInput}
              placeholder="6-digit code (numbers only)"
              placeholderTextColor={theme.colors.textMuted}
              value={joinRoomCode}
              onChangeText={(value) => setJoinRoomCode(value.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              inputMode="numeric"
            />
            {joinError ? <Text style={styles.joinError}>{joinError}</Text> : null}
            <Pressable
              style={styles.joinSubmitButton}
              onPress={async () => {
                const name = joinPlayerName.trim() || 'Player';
                const code = joinRoomCode.trim();
                if (!/^\d{6}$/.test(code)) {
                  setJoinError('Enter a 6-digit code (numbers only)');
                  return;
                }
                setJoinError(null);
                setJoinLoading(true);
                try {
                  await Multiplayer.joinRoom(code.toUpperCase(), name);
                  setShowJoinModal(false);
                  setJoinPlayerName('');
                  setJoinRoomCode('');
                  router.push('/multiplayer-truth-or-dare' as any);
                } catch (error) {
                  setJoinError(error instanceof Error ? error.message : 'Could not join');
                } finally {
                  setJoinLoading(false);
                }
              }}
              disabled={joinLoading}
            >
              {joinLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.joinSubmitButtonText}>Join</Text>
              )}
            </Pressable>
            <Pressable style={styles.joinCancelButton} onPress={() => setShowJoinModal(false)}>
              <Text style={styles.joinCancelText}>{t('common.cancel')}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000'
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12
  },
  settingsIconButton: {
    padding: 4
  },
  joinGameButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700'
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 8
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1C1C1E',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  filterChipOn: {
    backgroundColor: '#FFFFFF'
  },
  filterChipText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14
  },
  filterChipTextOn: {
    color: '#1A1A1A'
  },
  filterSpacer: {
    flex: 1
  },
  searchButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center'
  },
  searchButtonOn: {
    backgroundColor: '#3F3F46'
  },
  playerMenu: {
    marginHorizontal: 20,
    marginBottom: 8,
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 6
  },
  playerOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12
  },
  playerOptionOn: {
    backgroundColor: '#FFFFFF'
  },
  playerOptionText: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  playerOptionTextOn: {
    color: '#1A1A1A'
  },
  searchField: {
    marginHorizontal: 20,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16
  },
  scrollView: {
    flex: 1
  },
  scrollContent: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 96
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 12
  },
  groupMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  groupCount: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '700'
  },
  sectionLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800'
  },
  grid: {
    gap: 14
  },
  tile: {
    width: '100%',
    height: 184,
    borderRadius: 28,
    flexDirection: 'row',
    overflow: 'hidden'
  },
  tileImageWrap: {
    width: '40%',
    height: '100%'
  },
  tileImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover'
  },
  tileBody: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 16,
    paddingLeft: 16,
    paddingRight: 44,
    gap: 6
  },
  tileTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 26
  },
  tileDescription: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 19
  },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D9F99D',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  badgeFloating: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 2
  },
  badgeText: {
    color: '#14532D',
    fontWeight: '800',
    fontSize: 12
  },
  heartButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.72)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  pickBadge: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  pickText: {
    color: '#1A1A1A',
    fontWeight: '700',
    fontSize: 12
  },
  empty: {
    color: '#A1A1AA',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 32
  },
  tabBar: {
    flexGrow: 0,
    backgroundColor: '#000000'
  },
  tabBarContent: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 18,
    gap: 6,
    alignItems: 'center'
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999
  },
  tabOn: {
    backgroundColor: '#E879F9'
  },
  tabText: {
    color: '#A1A1AA',
    fontSize: 14,
    fontWeight: '700'
  },
  tabTextOn: {
    color: '#FFFFFF'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg
  },
  joinModalContent: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    width: '100%',
    maxWidth: 340
  },
  joinModalTitle: {
    ...theme.typography.h2,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg
  },
  joinInput: {
    ...theme.typography.body,
    backgroundColor: theme.colors.backgroundLight,
    color: theme.colors.text,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md
  },
  joinError: {
    ...theme.typography.bodySmall,
    color: theme.colors.error,
    marginBottom: theme.spacing.sm
  },
  joinSubmitButton: {
    backgroundColor: theme.gradients.primary[0],
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    marginBottom: theme.spacing.sm
  },
  joinSubmitButtonText: {
    ...theme.typography.body,
    color: '#fff',
    fontWeight: '600'
  },
  joinCancelButton: {
    padding: theme.spacing.sm,
    alignItems: 'center'
  },
  joinCancelText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary
  }
});
