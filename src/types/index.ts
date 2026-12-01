// Core type definitions for GameHub Master
// Based on specs/core/GameHubMaster.sdd.md

export interface Player {
  id: string;
  name: string;
  avatarColor: string;
  score?: number;
}

export interface GameSession {
  host: Player;
  players: Player[];
  selectedMode: string;
  reward?: string;
  winner?: Player;
}

export interface Mode {
  id: string;
  name: string;
  accentColor: string;
  warning?: string;
}

export interface GameSpec {
  id: string;
  name: string;
  category: string;
  modes: Mode[];
  rules: string[];
  setupConstraints: SetupConstraints;
  stateMachine: any; // Game-specific state machine
  contentProvider: any; // Game-specific content provider
  endCondition: EndCondition;
}

export interface SetupConstraints {
  minPlayers: number;
  maxPlayers: number;
  requiresModeSelection: boolean;
  rewardOptional: boolean;
}

export interface EndCondition {
  type: 'manual' | 'score' | 'rounds';
  target?: number;
}

// Game-specific content types
export interface TruthOrDareContent {
  id: string;
  type: 'truth' | 'dare';
  mode: string;
  intensity: number;
  text: string;
}

export interface NeverHaveIEverContent {
  id: string;
  mode: string;
  intensity: number;
  text: string;
}

export interface WouldYouRatherContent {
  id: string;
  mode: string;
  intensity: number;
  optionA: string;
  optionB: string;
}

export interface FuckMarryKillCard {
  id: number;
  groupTitle: string;
  names: string[];
  intensity: number;
  gradient: [string, string, string];
  categoryId: string;
}

export interface TrueFalseTriviaContent {
  id: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
  category: string;
}

export interface WhatIfContent {
  id: string;
  question: string;
  subtext: string;
  mode: string;
}

export interface MostLikelyToContent {
  id: string;
  mode: string;
  text: string;
}

// Navigation types
export type RootStackParamList = {
  Dashboard: undefined;
  GameSetup: { gameId: string };
  RulesPreview: { gameId: string };
  TruthOrDareGame: undefined;
  NeverHaveIEverGame: undefined;
  WouldYouRatherGame: undefined;
  SimpleTruthOrDareGame: undefined;
  SimpleWouldYouRatherGame: undefined;
  ResultScreen: { gameId: string };
};

export type GameId = 'truth_or_dare' | 'never_have_i_ever' | 'would_you_rather' | 'simple_truth_or_dare' | 'simple_would_you_rather' | 'fuck_marry_kill' | 'true_false_trivia' | 'what_if' | 'truth_or_drink' | 'kings_cup' | 'most_likely_to' | 'dice_of_love' | 'this_or_that' | 'trivia' | 'do_or_drink' | 'paranoia' | 'kiss_game' | 'spin_the_wheel' | 'guess_the_emoji' | 'spin_the_bottle' | 'mainstream_or_adult_film' | 'startup_or_scam' | 'florida_man' | 'info_vs_infox' | 'fun_trivia' | 'rapid_fire' | 'rapid_fire_challenge' | 'sticky_situation' | 'charades' | 'pig' | 'the_password_is' | 'read_my_lips' | 'challenge_champion' | 'through_the_green_glass_door' | 'blabble' | 'thumbs_up_thumbs_down' | 'impostor' | 'word_wizards' | 'matching_tiles' | 'uncensored_couples' | 'anonymous_roast_battle' | 'hot_takes' | 'werewolf' | 'twenty_questions' | 'punchlines' | 'caption_this' | 'red_flag' | 'just_one' | 'finish_the_story' | 'love_language_showdown' | 'know_me' | 'first_to_five' | 'most_likely_to_drink' | 'ride_the_bus' | 'chain_reaction' | 'confessional_count' | 'two_truths_after_dark' | 'rank_the_room' | 'flirt_or_fault' | 'seven_second_tension' | 'secret_pick' | 'spicy_scattergories';
