// Content provider for DO or Drink
// Dare challenges organized by phase

export interface DoOrDrinkContent {
  id: string;
  text: string;
  pack: string;
  intensity: number;
}

const PHASE_DARES: DoOrDrinkContent[] = [
  { id: 'dod_warmup_1', text: `Recite the alphabet backward in under 15 seconds.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_21', text: `Post a photo of your big toe on your Instagram story with no caption.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_41', text: `Let the person on your right whisper a "dark" secret in your ear; you can't react.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_2', text: `Let the person to your right redraw your eyebrows with a washable marker.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_22', text: `Let the person to your left send a text of their choice to your "Recent" contact.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_42', text: `Rate every player’s "dating potential" on a scale of 1-10.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_3', text: `Give a 30-second heartfelt toast to a random object in the room (e.g., the toaster).`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_23', text: `Change your Facebook/Social relationship status to "It’s Complicated."`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_43', text: `Reveal the most embarrassing thing you've ever done on a first date.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_4', text: `Swap your shirt with the person to your left for the next 3 rounds.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_24', text: `FaceTime a family member and stay completely silent while staring at them for 30 seconds.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_44', text: `Let someone rewrite your Tinder/Hinge bio for the next 10 minutes.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_5', text: `Talk like a pirate (including "Arrrghs") until your next turn.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_25', text: `Show the group your "Screen Time" stats for the last week. No hiding.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_45', text: `Sit on the lap of the person to your left for the next two rounds.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_6', text: `Try to lick your own elbow for 30 seconds.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_26', text: `Reply to a random celebrity’s latest post with: "I can't believe you'd say that to me."`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_46', text: `Describe your "type" using only items you can find in a hardware store.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_7', text: `Balance a spoon on your nose for 1 full minute.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_27', text: `Let the group scroll through your 10 most recent photos in your gallery.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_47', text: `Send a "😉" emoji to the last person you DM’d with no context.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_8', text: `Do your best impression of another player in the room until they guess who it is.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_28', text: `Send a "Thinking of you" text to the 5th person in your contact list.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_48', text: `Remove one item of clothing (socks and hats count... for now).`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_9', text: `Perform a dramatic reading of the most boring text message you’ve received today.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_29', text: `Read your last 5 Google searches out loud to the group.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_49', text: `Reveal who in the room you would most likely want to be stranded on an island with.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_10', text: `Give a "Life Hack" to the group that is completely useless and nonsensical.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_30', text: `Let someone send a random emoji of their choice to your boss or a professor.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_50', text: `Blindfolded, let someone feed you a "mystery" (edible) item from the kitchen.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_11', text: `Hold a plank for 45 seconds while the group asks you personal questions.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_31', text: `Record yourself doing a viral TikTok dance and post it (or send it to a group chat).`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_51', text: `Do a "slow-motion" seductive dance to a very un-sexy song (like "Baby Shark").`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_12', text: `Let the group give you a new nickname that you must answer to for the rest of the night.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_32', text: `Call a pizza place and try to order something they don't sell (like a tire or a tuxedo).`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_52', text: `Let the person across from you give you a "hickey" (or a temporary pen-mark version).`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_13', text: `Whisper everything you say for the next two rounds.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_33', text: `Let the group choose a contact for you to call and ask: "Do you believe in aliens?"`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_53', text: `Show the group your most used emojis. They tell a story about your love life.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_14', text: `Try to juggle three random items chosen by the group.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_34', text: `Put your phone on speaker and let the group listen to your next incoming call.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_54', text: `Give a 1-minute "TED Talk" on why you are actually a catch in the bedroom.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_15', text: `Do your best "runway walk" across the room and pose for a "paparazzi" photo.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_35', text: `Like every single post from someone you haven't talked to in 5 years.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_55', text: `Let someone go through your "Hidden" or "Recently Deleted" photo folder.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_16', text: `Put as many marshmallows (or crackers) in your mouth as possible and say your name.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_36', text: `Give your phone to the player across from you; they get to write your next Tweet/Status.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_56', text: `Call your crush (or ex) and hang up as soon as they answer.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_17', text: `Spin in circles 10 times and then try to walk a straight line across the room.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_37', text: `Open your "Notes" app and read the most random or embarrassing note you have.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_57', text: `Tell the group about your most awkward romantic rejection.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_18', text: `Act like a dog begging for a treat until someone "feeds" you a snack.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_38', text: `Change your profile picture to a blurry photo of a sandwich for 24 hours.`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_58', text: `Let the group choose two people who have to "7 Minutes in Heaven" (closet optional).`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_19', text: `Drink a glass of water without using your hands.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_39', text: `Send a voice note to a friend singing the chorus of "Wrecking Ball."`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_59', text: `Hand your phone to the group; they get to look at your DM requests.`, pack: 'spicy-stuff', intensity: 4 },
  { id: 'dod_warmup_20', text: `Let someone draw a "tattoo" on your arm with a pen; they choose the design.`, pack: 'warmup', intensity: 1 },
  { id: 'dod_digital-chaos_40', text: `Let the group see your "Battery Usage"—which app are you wasting your life on?`, pack: 'digital-chaos', intensity: 2 },
  { id: 'dod_spicy-stuff_60', text: `Kiss the person to your right on the cheek—or take a double shot.`, pack: 'spicy-stuff', intensity: 4 },
];

// Phase-specific dares
export const daresByPack: Record<string, DoOrDrinkContent[]> = {
  'warmup': PHASE_DARES.filter(d => d.pack === 'warmup'),
  'digital-chaos': PHASE_DARES.filter(d => d.pack === 'digital-chaos'),
  'spicy-stuff': PHASE_DARES.filter(d => d.pack === 'spicy-stuff'),
};

export const getAllDares = (selectedPacks: string[]): DoOrDrinkContent[] => {
  if (selectedPacks.length === 0) {
    return PHASE_DARES;
  }

  const allDares: DoOrDrinkContent[] = [];
  selectedPacks.forEach(pack => {
    const packDares = daresByPack[pack] || PHASE_DARES;
    allDares.push(...packDares);
  });

  // Remove duplicates by id
  const uniqueDares = allDares.filter((dare, index, self) =>
    index === self.findIndex(d => d.id === dare.id)
  );

  return uniqueDares;
};

export const getRandomDares = (selectedPacks: string[], count: number = 20): DoOrDrinkContent[] => {
  const allDares = getAllDares(selectedPacks);
  const shuffled = [...allDares].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
};
